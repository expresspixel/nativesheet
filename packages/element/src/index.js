import { NativeSheet } from '@nativesheet/core'

const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
const parse = (v) => {
  if (v === '') return true
  try {
    return JSON.parse(v)
  } catch {
    return v
  }
}
const SKIP = new Set(['id', 'class', 'style', 'src', 'slot', 'title', 'hidden'])

/**
 * <native-sheet> custom element.
 *
 *   <native-sheet height="300" formulas>
 *     <script type="application/json">{ "data": [[1, 2, "=A1+B1"]] }</script>
 *   </native-sheet>
 *
 * Config sources, merged in order: inline JSON script, `src` URL (JSON), `options` attribute (JSON),
 * any other attribute (`row-headers="false"` -> rowHeaders: false), and the `data` / `columns` attributes.
 * Properties: el.grid (the NativeSheet instance), el.data, el.columns, el.options.
 * Events: 'ready', 'change' (detail: { changes, source }), 'select' (detail: range),
 * 'saved' (detail: { payload, response }), 'save-error' (detail: { error, payload }).
 * Methods: el.save() sends pending edits (with save-url / onSave).
 */
export class NativeSheetElement extends HTMLElement {
  static observedAttributes = ['data', 'columns', 'options', 'height', 'read-only']

  constructor() {
    super()
    this._props = {}
  }

  connectedCallback() {
    if (this.grid || this._starting) return
    this._starting = true
    // Wait for children (the inline JSON script) when the tag is parsed before the page finishes.
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => this._init(), { once: true })
    else queueMicrotask(() => this._init())
  }

  disconnectedCallback() {
    queueMicrotask(() => {
      if (this.isConnected || !this.grid) return
      this._props.data = this.grid.data
      this.grid.destroy()
      this.grid = null
    })
  }

  async _init() {
    if (!this.isConnected) return (this._starting = false)
    const config = this._config()
    const src = this.getAttribute('src')
    if (src) {
      const json = await (await fetch(src)).json()
      Object.assign(config, Array.isArray(json) ? { data: json } : json, this._attrConfig())
    }
    this._starting = false
    if (this.grid || !this.isConnected) return
    const grid = (this.grid = new NativeSheet(this, config))
    grid.on('change', (changes, source) => this.dispatchEvent(new CustomEvent('change', { detail: { changes, source } })))
    grid.on('select', (range) => this.dispatchEvent(new CustomEvent('select', { detail: range })))
    grid.on('saved', (payload, response) => this.dispatchEvent(new CustomEvent('saved', { detail: { payload, response } })))
    grid.on('saveError', (error, payload) => this.dispatchEvent(new CustomEvent('save-error', { detail: { error, payload } })))
    this.dispatchEvent(new CustomEvent('ready', { detail: grid }))
  }

  _attrConfig() {
    const cfg = {}
    for (const { name, value } of this.attributes) {
      if (SKIP.has(name)) continue
      if (name === 'options') Object.assign(cfg, parse(value))
      else cfg[camel(name)] = parse(value)
    }
    return cfg
  }

  _config() {
    const script = this.querySelector('script[type="application/json"]')
    const inline = script ? JSON.parse(script.textContent || '{}') : {}
    return { ...(Array.isArray(inline) ? { data: inline } : inline), ...this._attrConfig(), ...this._props }
  }

  attributeChangedCallback(name, old, value) {
    if (!this.grid || old === value) return
    this.grid.update(name === 'options' ? parse(value) : { [camel(name)]: parse(value) })
  }

  save(force) {
    return this.grid ? this.grid.save(force) : Promise.resolve(false)
  }

  get data() {
    return this.grid ? this.grid.data : this._props.data
  }
  set data(data) {
    this.grid ? this.grid.update({ data }) : (this._props.data = data)
  }
  get columns() {
    return this.grid ? this.grid.columns : this._props.columns
  }
  set columns(columns) {
    this.grid ? this.grid.update({ columns }) : (this._props.columns = columns)
  }
  get options() {
    return this.grid ? this.grid.opts : this._props
  }
  set options(options) {
    this.grid ? this.grid.update(options) : Object.assign(this._props, options)
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('native-sheet'))
  customElements.define('native-sheet', NativeSheetElement)

export * from '@nativesheet/core'
