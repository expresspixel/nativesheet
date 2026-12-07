import { createTable, getCoreRowModel, getSortedRowModel, getFilteredRowModel } from '@tanstack/table-core'
import { Virtualizer, elementScroll, observeElementOffset, observeElementRect } from '@tanstack/virtual-core'
import { injectStyles } from './style.js'
import { types } from './types.js'

/** Column index to spreadsheet letters: 0 -> A, 26 -> AA. */
export const colName = (i) => {
  let s = ''
  for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s
  return s
}

/** Change sources that come from the user (they respect readOnly and validation). */
export const UI_SOURCES = new Set(['edit', 'paste', 'cut', 'clear'])

const DEFAULTS = {
  height: 'auto', // number, CSS size, or 'auto' (fit rows, up to maxHeight)
  maxHeight: 500,
  rowHeight: 28,
  colWidth: 110,
  headerHeight: 30,
  rowHeaderWidth: 'auto',
  rowHeaders: true,
  colHeaders: true,
  minRows: 0,
  minCols: 0,
  readOnly: false,
  sortable: true,
  resizable: true,
  overscan: 4,
}

const KEYS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const h = (tag, cls) => Object.assign(document.createElement(tag), cls ? { className: cls } : {})
const sync = (box, n) => {
  while (box.children.length < n) box.appendChild(document.createElement('div'))
  while (box.children.length > n) box.lastChild.remove()
  return box.children
}

/**
 * @typedef {Object} Column
 * @property {string|number} [key]   property name (object rows) or index (array rows)
 * @property {string} [title]        header text
 * @property {'text'|'numeric'|'checkbox'|'dropdown'|'date'|string} [type]
 * @property {number} [width]
 * @property {boolean} [readOnly]
 * @property {any[]} [source]        options for dropdown columns
 * @property {Intl.NumberFormatOptions} [format]  number format for numeric columns
 * @property {(el: HTMLElement, value: any, ctx: object) => void} [renderer]
 *
 * @typedef {{ name?: string, install: (grid: NativeSheet, options?: object) => (void|(() => void)) } | ((grid: NativeSheet, options?: object) => (void|(() => void)))} Plugin
 */

export class NativeSheet {
  /** Plugins that can be switched on with a boolean option of the same name. */
  static plugins = {}
  /** Register a plugin so `new NativeSheet(el, { [plugin.name]: true })` turns it on. */
  static register(plugin) {
    if (!Object.hasOwn(this, 'plugins')) this.plugins = { ...this.plugins }
    this.plugins[plugin.name] = plugin
  }

  /**
   * @param {HTMLElement|string} el  container element or CSS selector
   * @param {object} [options]
   */
  constructor(el, options = {}) {
    this.el = typeof el === 'string' ? document.querySelector(el) : el
    this.opts = { ...DEFAULTS, ...options }
    this._hooks = {}
    this._teardowns = []
    this.sorting = []
    this.filters = []
    this.globalFilter = ''
    this.sel = null
    this.editing = null
    this._setData(options.data, options.columns)
    if (this.opts.injectStyles !== false) injectStyles()
    this._mount()
    for (const [name, plugin] of Object.entries(this.constructor.plugins)) {
      const flag = this.opts[name] ?? plugin.defaultEnabled
      if (flag) this.use(plugin, typeof flag === 'object' ? flag : {})
    }
    for (const p of this.opts.plugins || []) Array.isArray(p) ? this.use(p[0], p[1]) : this.use(p)
    this.render()
  }

  // ---------------------------------------------------------------- plugins & hooks

  /** Install a plugin. Returns the grid so calls can be chained. */
  use(plugin, options = {}) {
    const install = typeof plugin === 'function' ? plugin : plugin.install
    const teardown = install(this, options)
    if (typeof teardown === 'function') this._teardowns.push(teardown)
    this.render()
    return this
  }

  /** Listen to an event or hook. Returns a function that removes the listener. */
  on(name, fn) {
    ;(this._hooks[name] ||= []).push(fn)
    return () => this.off(name, fn)
  }

  off(name, fn) {
    this._hooks[name] = (this._hooks[name] || []).filter((f) => f !== fn)
  }

  emit(name, ...args) {
    for (const fn of this._hooks[name] || []) fn(...args)
  }

  /** Run `value` through every listener of `name`; a listener returns a new value or undefined to keep it. */
  pipe(name, value, ...args) {
    for (const fn of this._hooks[name] || []) {
      const out = fn(value, ...args)
      if (out !== undefined) value = out
      if (value === false && name.startsWith('before')) return false
    }
    return value
  }

  // ---------------------------------------------------------------- data

  _setData(data, columns) {
    const o = this.opts
    const rows = data ?? []
    this._colDefs = columns
    if (!columns) {
      const first = rows[0]
      if (first && !Array.isArray(first)) columns = Object.keys(first).map((key) => ({ key }))
      else {
        let n = o.minCols
        for (let i = 0; i < Math.min(rows.length, 1000); i++) n = Math.max(n, rows[i]?.length || 0)
        columns = Array.from({ length: n }, () => ({}))
      }
    }
    this.columns = columns.map((c, i) => {
      const col = typeof c === 'string' ? { key: c } : { ...c }
      col.key ??= i
      col.title ??= typeof col.key === 'string' ? col.key : colName(i)
      col.type ??= 'text'
      return col
    })
    this.data = rows
    const objects = typeof this.columns[0]?.key === 'string'
    while (this.data.length < o.minRows) this.data.push(objects ? {} : [])
    this._invalidate(true)
  }

  /** Update options (data, columns, height, readOnly, ...) after creation. */
  update(options = {}) {
    Object.assign(this.opts, options)
    if ('data' in options || 'columns' in options)
      this._setData(options.data ?? this.data, 'columns' in options ? options.columns : this._colDefs)
    this.colV?.measure()
    this.rowV?.measure()
    this.render()
  }

  _invalidate(structural) {
    this._order = undefined
    if (structural) this.emit('reset')
  }

  /** The source data array (edited in place). */
  getData() {
    return this.data
  }

  /** Raw stored value (a formula stays as its text, e.g. "=SUM(A1:A3)"). Indexes are physical. */
  getSourceValue(row, col) {
    const r = this.data[row]
    return r == null || !this.columns[col] ? undefined : r[this.columns[col].key]
  }

  /** Computed value (formulas evaluated). Indexes are physical. */
  getValue(row, col) {
    return this.pipe('value', this.getSourceValue(row, col), row, col)
  }

  /** Text shown in the cell. */
  getText(row, col) {
    const v = this.getValue(row, col)
    const column = this.columns[col]
    const type = types[column.type] || {}
    if (v == null) return ''
    if (typeof v === 'object' && 'error' in v) return String(v.error)
    if (type.format) return String(type.format(v, column))
    if (typeof v === 'number') return String(+v.toPrecision(15))
    return String(v)
  }

  isReadOnly(row, col) {
    const c = this.columns[col]
    if (this.opts.readOnly) return true
    return typeof c?.readOnly === 'function' ? !!c.readOnly(row, this) : !!c?.readOnly
  }

  /**
   * Write many cells at once. `changes` is a list of [physicalRow, col, value].
   * @param {Array<[number, number, any]>} list
   * @param {string} [source] 'api' (default), 'edit', 'paste', 'undo', ...
   */
  setCells(list, source = 'api') {
    let changes = list
      .filter(([r, c]) => this.data[r] && this.columns[c] && !(UI_SOURCES.has(source) && this.isReadOnly(r, c)))
      .map(([row, col, value]) => ({ row, col, old: this.getSourceValue(row, col), value: this._coerce(col, value) }))
    changes = this.pipe('beforeChange', changes, source)
    if (!changes || !changes.length) return false
    for (const { row, col, value } of changes) this.data[row][this.columns[col].key] = value
    this._invalidate()
    this.emit('change', changes, source)
    this.render()
    return true
  }

  setCell(row, col, value, source) {
    return this.setCells([[row, col, value]], source)
  }

  _coerce(col, v) {
    const type = types[this.columns[col].type]
    return typeof v === 'string' && v[0] === '=' ? v : type?.parse ? type.parse(v, this.columns[col]) : v
  }

  insertRows(at = this.data.length, count = 1) {
    const objects = typeof this.columns[0]?.key === 'string'
    this.data.splice(at, 0, ...Array.from({ length: count }, () => (objects ? {} : [])))
    this._invalidate(true)
    this.emit('rows', { type: 'insert', at, count })
    this.render()
  }

  removeRows(at, count = 1) {
    this.data.splice(at, count)
    this._invalidate(true)
    this.emit('rows', { type: 'remove', at, count })
    this.sel = null
    this.render()
  }

  // ---------------------------------------------------------------- sorting & filtering (TanStack Table)

  /** Sort by a column. dir: 'asc' | 'desc' | null (clear). */
  sort(col, dir = 'asc') {
    this.sorting = dir ? [{ id: String(col), desc: dir === 'desc' }] : []
    this._invalidate()
    this.emit('sort', this.sorting)
    this.render()
  }

  /** Filter a column (case-insensitive "contains"). Pass '' or null to clear. */
  filter(col, value) {
    this.filters = this.filters.filter((f) => f.id !== String(col))
    if (value != null && value !== '') this.filters.push({ id: String(col), value })
    this._invalidate()
    this.render()
  }

  /** Show only rows where any cell contains `text`. */
  search(text) {
    this.globalFilter = text || ''
    this._invalidate()
    this.render()
  }

  _getOrder() {
    if (this._order !== undefined) return this._order
    if (!this.sorting.length && !this.filters.length && !this.globalFilter) return (this._order = null)
    const columns = this.columns.map((col, c) => ({
      id: String(c),
      accessorFn: (_, r) => {
        const v = this.getValue(r, c)
        return v === '' || v == null ? undefined : v && typeof v === 'object' ? String(v.error ?? v) : v
      },
      sortingFn: col.sortingFn ?? (col.type === 'numeric' ? 'basic' : 'alphanumeric'),
      filterFn: col.filterFn ?? 'includesString',
      sortUndefined: 'last',
    }))
    const table = createTable({
      data: this.data,
      columns,
      state: {},
      onStateChange() {},
      renderFallbackValue: null,
      globalFilterFn: 'includesString',
      getColumnCanGlobalFilter: () => true,
      getCoreRowModel: getCoreRowModel(),
      getFilteredRowModel: getFilteredRowModel(),
      getSortedRowModel: getSortedRowModel(),
    })
    table.setOptions((p) => ({
      ...p,
      state: { ...table.initialState, sorting: this.sorting, columnFilters: this.filters, globalFilter: this.globalFilter },
    }))
    return (this._order = table.getRowModel().rows.map((r) => r.index))
  }

  /** Number of visible rows (after filtering). */
  rowCount() {
    const o = this._getOrder()
    return o ? o.length : this.data.length
  }

  /** Visible (sorted/filtered) row index -> index in the data array. */
  toPhysicalRow(visualRow) {
    const o = this._getOrder()
    return o ? o[visualRow] : visualRow
  }

  toVisualRow(row) {
    const o = this._getOrder()
    return o ? o.indexOf(row) : row
  }

  // ---------------------------------------------------------------- selection

  /** Select a cell or a range (visual row indexes). */
  select(r, c, r2 = r, c2 = c) {
    const nr = this.rowCount() - 1
    const nc = this.columns.length - 1
    if (nr < 0 || nc < 0) return
    this.sel = { r: clamp(r, 0, nr), c: clamp(c, 0, nc), r2: clamp(r2, 0, nr), c2: clamp(c2, 0, nc) }
    this.scrollTo(this.sel.r2, this.sel.c2)
    this.emit('select', this.getRange())
    this._paint()
  }

  /** Normalized selection { r1, c1, r2, c2 } in visual rows, or null. */
  getRange() {
    const s = this.sel
    if (!s) return null
    return { r1: Math.min(s.r, s.r2), c1: Math.min(s.c, s.c2), r2: Math.max(s.r, s.r2), c2: Math.max(s.c, s.c2) }
  }

  /** Computed values of the selected range as a 2D array. */
  getSelectedData() {
    const g = this.getRange()
    if (!g) return []
    const out = []
    for (let r = g.r1; r <= g.r2; r++) {
      const row = []
      const pr = this.toPhysicalRow(r)
      for (let c = g.c1; c <= g.c2; c++) {
        const v = this.getValue(pr, c)
        row.push(v && typeof v === 'object' && 'error' in v ? v.error : v)
      }
      out.push(row)
    }
    return out
  }

  /** Clear every cell in the selection. */
  clearSelection(source = 'clear') {
    const g = this.getRange()
    if (!g) return
    const changes = []
    for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) changes.push([this.toPhysicalRow(r), c, null])
    this.setCells(changes, source)
  }

  scrollTo(r, c) {
    if (!this.rowV) return
    if (r != null) this.rowV.scrollToIndex(r)
    if (c != null) this.colV.scrollToIndex(c)
  }

  focus() {
    this.input?.focus({ preventScroll: true })
  }

  // ---------------------------------------------------------------- DOM

  _cssSize(v) {
    return typeof v === 'number' ? v + 'px' : v
  }

  _hh() {
    return this.opts.colHeaders ? this.opts.headerHeight : 0
  }

  _rhw() {
    const w = this.opts.rowHeaderWidth
    return !this.opts.rowHeaders ? 0 : w === 'auto' ? Math.max(40, 16 + 8 * String(this.data.length).length) : w
  }

  _mount() {
    const root = (this.root = h('div', 'ns-root'))
    this.viewport = h('div', 'ns-viewport')
    this.spacer = h('div', 'ns-spacer')
    this.header = h('div', 'ns-header')
    this.corner = h('div', 'ns-corner')
    this.headCells = h('div', 'ns-hcells')
    this.rowHead = h('div', 'ns-rowhead')
    this.body = h('div', 'ns-body')
    this.input = h('textarea', 'ns-focus')
    this.input.setAttribute('aria-label', 'Spreadsheet')
    this.header.append(this.corner, this.headCells)
    this.spacer.append(this.header, this.rowHead, this.body)
    this.viewport.append(this.spacer)
    root.append(this.viewport, this.input)
    this.el.append(root)

    const mk = (horizontal) =>
      new Virtualizer({
        count: 0,
        horizontal,
        getScrollElement: () => this.viewport,
        estimateSize: horizontal ? (i) => this.columns[i]?.width ?? this.opts.colWidth : () => this.opts.rowHeight,
        scrollMargin: horizontal ? this._rhw() : this._hh(),
        scrollPaddingStart: horizontal ? this._rhw() : this._hh(),
        overscan: this.opts.overscan,
        initialRect: { width: 800, height: 400 },
        scrollToFn: elementScroll,
        observeElementRect,
        observeElementOffset,
        onChange: () => this._paint(),
      })
    this.rowV = mk(false)
    this.colV = mk(true)
    this._teardowns.push(this.rowV._didMount(), this.colV._didMount())

    this._bindEvents()
  }

  render() {
    if (!this.rowV) return
    for (const [v, count, horizontal] of [
      [this.rowV, this.rowCount(), false],
      [this.colV, this.columns.length, true],
    ]) {
      const margin = horizontal ? this._rhw() : this._hh()
      v.setOptions({ ...v.options, count, scrollMargin: margin, scrollPaddingStart: margin })
      v._willUpdate()
    }
    const o = this.opts
    this.root.style.height =
      o.height === 'auto'
        ? Math.min(this._hh() + this.rowCount() * o.rowHeight + 18, o.maxHeight) + 'px'
        : this._cssSize(o.height)
    if (this.sel) {
      const nr = this.rowCount() - 1
      if (nr < 0) this.sel = null
      else for (const k of ['r', 'r2']) this.sel[k] = Math.min(this.sel[k], nr)
    }
    this._paint()
  }

  _paint() {
    if (!this.rowV) return
    const o = this.opts
    const hh = this._hh()
    const rhw = this._rhw()
    const rows = this.rowV.getVirtualItems()
    const cols = this.colV.getVirtualItems()
    const g = this.getRange()
    const s = this.sel

    this.spacer.style.width = rhw + this.colV.getTotalSize() + 'px'
    this.header.style.height = hh + 'px'
    this.header.style.display = hh ? '' : 'none'
    this.corner.style.cssText = `width:${rhw}px;height:${hh}px;display:${rhw ? '' : 'none'}`
    this.rowHead.style.cssText = `width:${rhw}px;height:${this.rowV.getTotalSize()}px;display:${rhw ? '' : 'none'}`

    // column headers
    if (hh) {
      const els = sync(this.headCells, cols.length)
      cols.forEach((c, i) => {
        const el = els[i]
        const col = this.columns[c.index]
        const sort = this.sorting[0]?.id === String(c.index) ? (this.sorting[0].desc ? 'desc' : 'asc') : ''
        el.className = 'ns-hcell' + (g && c.index >= g.c1 && c.index <= g.c2 ? ' ns-hl' : '')
        el.style.cssText = `left:${c.start}px;width:${c.size}px;height:${hh}px;line-height:${hh - 1}px`
        el.dataset.col = c.index
        el.dataset.sort = sort
        el.textContent = col.title
      })
    }

    // row headers
    if (rhw) {
      const els = sync(this.rowHead, rows.length)
      rows.forEach((r, i) => {
        const el = els[i]
        el.className = 'ns-rcell' + (g && r.index >= g.r1 && r.index <= g.r2 ? ' ns-hl' : '')
        el.style.cssText = `top:${r.start - hh}px;width:${rhw}px;height:${r.size}px;line-height:${r.size - 1}px`
        el.dataset.row = r.index
        el.textContent = this.toPhysicalRow(r.index) + 1
      })
    }

    // cells
    const els = sync(this.body, rows.length * cols.length)
    let k = 0
    for (const r of rows) {
      const pr = this.toPhysicalRow(r.index)
      for (const c of cols) {
        const el = els[k++]
        const col = this.columns[c.index]
        const type = types[col.type] || {}
        const inSel = g && r.index >= g.r1 && r.index <= g.r2 && c.index >= g.c1 && c.index <= g.c2
        const active = s && s.r === r.index && s.c === c.index
        const value = this.getValue(pr, c.index)
        el.className =
          'ns-cell' +
          (type.className ? ' ' + type.className : '') +
          (col.className ? ' ' + col.className : '') +
          (inSel ? ' ns-sel' : '') +
          (active ? ' ns-active' : '') +
          (this.isReadOnly(pr, c.index) ? ' ns-ro' : '') +
          (value && typeof value === 'object' && 'error' in value ? ' ns-error' : '')
        el.style.cssText = `left:${c.start}px;top:${r.start}px;width:${c.size}px;height:${r.size}px;line-height:${r.size - 1}px`
        el.dataset.r = r.index
        el.dataset.c = c.index
        const ctx = { row: pr, col: c.index, visualRow: r.index, value, column: col, grid: this }
        if (col.renderer) {
          el.textContent = ''
          col.renderer(el, value, ctx)
        } else el.textContent = this.getText(pr, c.index)
        this.emit('cell', el, ctx)
      }
    }
    this.emit('render')
  }

  // ---------------------------------------------------------------- events

  _bindEvents() {
    const listen = (target, type, fn, opts) => {
      target.addEventListener(type, fn, opts)
      this._teardowns.push(() => target.removeEventListener(type, fn, opts))
    }
    const cellOf = (e) => {
      const el = e.target.closest?.('.ns-cell')
      return el && { r: +el.dataset.r, c: +el.dataset.c }
    }
    let dragging = null

    listen(this.root, 'pointerdown', (e) => {
      if (this.editing && e.target === this.editing.el) return
      if (this.editing) this._endEdit(true)
      if (e.button !== 0) return
      e.preventDefault()
      this.focus()
      const t = e.target
      const cell = cellOf(e)
      if (cell) {
        const s = this.sel
        if (e.shiftKey && s) this.select(s.r, s.c, cell.r, cell.c)
        else this.select(cell.r, cell.c)
        dragging = 'cells'
      } else if (t.classList.contains('ns-hcell')) {
        const c = +t.dataset.col
        if (this.opts.resizable && e.offsetX > t.offsetWidth - 6) {
          dragging = { col: c, x: e.clientX, w: t.offsetWidth }
        } else if (e.shiftKey && this.sel) {
          this.select(0, this.sel.c, this.rowCount() - 1, c)
        } else if (this.opts.sortable) {
          const cur = this.sorting[0]?.id === String(c) ? (this.sorting[0].desc ? 'desc' : 'asc') : null
          this.sort(c, cur === null ? 'asc' : cur === 'asc' ? 'desc' : null)
        } else this.select(0, c, this.rowCount() - 1, c)
      } else if (t.classList.contains('ns-rcell')) {
        const r = +t.dataset.row
        if (e.shiftKey && this.sel) this.select(this.sel.r, 0, r, this.columns.length - 1)
        else this.select(r, 0, r, this.columns.length - 1)
        dragging = 'rows'
      } else if (t === this.corner) {
        this.select(0, 0, this.rowCount() - 1, this.columns.length - 1)
      }
    })

    listen(this.root.ownerDocument, 'pointermove', (e) => {
      if (!dragging) return
      if (dragging.col != null) {
        this.columns[dragging.col].width = Math.max(30, dragging.w + e.clientX - dragging.x)
        this.colV.measure()
        this._paint()
        return
      }
      const el = document.elementFromPoint(e.clientX, e.clientY)
      if (!el || !this.root.contains(el)) return
      const s = this.sel
      if (dragging === 'cells' && el.classList.contains('ns-cell') && s) {
        const r = +el.dataset.r
        const c = +el.dataset.c
        if (r !== s.r2 || c !== s.c2) this.select(s.r, s.c, r, c)
      } else if (dragging === 'rows' && el.classList.contains('ns-rcell') && s) {
        this.select(s.r, 0, +el.dataset.row, this.columns.length - 1)
      }
    })

    listen(this.root.ownerDocument, 'pointerup', () => {
      if (dragging?.col != null) this.emit('columnResize', dragging.col, this.columns[dragging.col].width)
      dragging = null
    })

    listen(this.root, 'click', (e) => {
      const cell = cellOf(e)
      if (cell && !e.shiftKey && types[this.columns[cell.c].type]?.toggle) this._toggle()
    })

    listen(this.root, 'dblclick', (e) => {
      const cell = cellOf(e)
      if (cell && !types[this.columns[cell.c].type]?.toggle) this.edit()
    })

    listen(this.input, 'keydown', (e) => this._onKey(e))
  }

  _onKey(e) {
    this.emit('keydown', e)
    if (e.defaultPrevented || !this.sel) return
    const s = this.sel
    const mod = e.ctrlKey || e.metaKey
    const nr = this.rowCount() - 1
    const nc = this.columns.length - 1
    const go = (r, c, extend) => (extend ? this.select(s.r, s.c, r, c) : this.select(r, c))
    const cur = e.shiftKey ? { r: s.r2, c: s.c2 } : s
    let handled = true

    if (KEYS[e.key]) {
      const [dr, dc] = KEYS[e.key]
      const r = mod ? (dr < 0 ? 0 : dr > 0 ? nr : cur.r) : cur.r + dr
      const c = mod ? (dc < 0 ? 0 : dc > 0 ? nc : cur.c) : cur.c + dc
      go(r, c, e.shiftKey)
    } else if (e.key === 'Tab') go(s.r, s.c + (e.shiftKey ? -1 : 1))
    else if (e.key === 'Home') go(mod ? 0 : cur.r, 0, e.shiftKey)
    else if (e.key === 'End') go(mod ? nr : cur.r, nc, e.shiftKey)
    else if (e.key === 'PageDown' || e.key === 'PageUp') {
      const page = Math.max(1, Math.floor((this.viewport.clientHeight - this._hh()) / this.opts.rowHeight))
      go(cur.r + (e.key === 'PageDown' ? page : -page), cur.c, e.shiftKey)
    } else if (e.key === 'Enter' || e.key === 'F2') this.edit()
    else if (e.key === 'Delete' || e.key === 'Backspace') this.clearSelection()
    else if (mod && e.key.toLowerCase() === 'a') this.select(0, 0, nr, nc)
    else if (e.key === ' ' && types[this.columns[s.c].type]?.toggle) this._toggle()
    else if (e.key.length === 1 && !mod && !e.altKey) this.edit(e.key)
    else handled = false
    if (handled) e.preventDefault()
  }

  _toggle() {
    const g = this.getRange()
    const changes = []
    for (let r = g.r1; r <= g.r2; r++)
      for (let c = g.c1; c <= g.c2; c++)
        if (types[this.columns[c].type]?.toggle) {
          const pr = this.toPhysicalRow(r)
          changes.push([pr, c, !this.getSourceValue(pr, c)])
        }
    this.setCells(changes, 'edit')
  }

  // ---------------------------------------------------------------- editing

  /** Open the editor on the active cell. `initial` replaces the content (typing to overwrite). */
  edit(initial) {
    const s = this.sel
    if (!s || this.editing) return
    const row = this.toPhysicalRow(s.r)
    const col = this.columns[s.c]
    if (this.isReadOnly(row, s.c)) return
    const type = types[col.type] || {}
    if (type.toggle) return this._toggle()
    this.scrollTo(s.r, s.c)
    const kind = col.editor ?? type.editor ?? 'text'
    const el = h(kind === 'select' ? 'select' : 'input', 'ns-editor')
    if (kind === 'select') {
      for (const opt of [''].concat(col.source || [])) el.append(Object.assign(h('option'), { value: opt, textContent: opt }))
    } else if (kind === 'date') el.type = 'date'
    const raw = this.getSourceValue(row, s.c)
    el.value = initial ?? (raw == null ? '' : String(raw))
    const rm = this.rowV.measurementsCache[s.r]
    const cm = this.colV.measurementsCache[s.c]
    el.style.cssText = `left:${cm.start}px;top:${rm.start}px;min-width:${cm.size}px;height:${rm.size}px`
    this.spacer.append(el)
    this.editing = { el, row, col: s.c }
    el.addEventListener('keydown', (e) => {
      e.stopPropagation()
      if (e.key === 'Escape') this._endEdit(false)
      else if (e.key === 'Enter') this._endEdit(true, e.shiftKey ? -1 : 1, 0)
      else if (e.key === 'Tab') this._endEdit(true, 0, e.shiftKey ? -1 : 1)
      else return
      e.preventDefault()
    })
    el.addEventListener('blur', () => this._endEdit(true))
    el.focus()
    if (kind === 'text' && initial == null) el.select?.()
    this.emit('editStart', this.editing)
  }

  _endEdit(commit, dr = 0, dc = 0) {
    const ed = this.editing
    if (!ed) return
    this.editing = null
    const value = ed.el.value
    ed.el.remove()
    this.focus()
    const old = this.getSourceValue(ed.row, ed.col)
    if (commit && value !== (old == null ? '' : String(old))) this.setCell(ed.row, ed.col, value, 'edit')
    if (dr || dc) this.select(this.sel.r + dr, this.sel.c + dc)
    this.emit('editEnd', ed)
  }

  /** Remove the grid and all listeners. */
  destroy() {
    this._endEdit(false)
    for (const t of this._teardowns.splice(0)) t()
    this.root?.remove()
    this.rowV = this.colV = this.root = null
    this.emit('destroy')
    this._hooks = {}
  }
}
