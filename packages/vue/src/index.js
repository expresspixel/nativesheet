import { defineComponent, h, onBeforeUnmount, onMounted, ref, shallowRef, toRaw, watch } from 'vue'
import { NativeSheet as Grid } from '@nativesheet/core'

const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase())

/**
 * <NativeSheet :data="rows" :columns="cols" :height="400" formulas @change="onChange" />
 *
 * `data`, `columns` and `options` are props; any other attribute becomes a grid option
 * (`row-headers="false"`, `:read-only="true"`, bare `formulas` = true).
 * Template ref exposes `grid` (the NativeSheet instance).
 */
export const NativeSheet = defineComponent({
  name: 'NativeSheet',
  inheritAttrs: false,
  props: { data: Array, columns: Array, options: Object },
  emits: ['change', 'select', 'ready', 'saved', 'save-error'],
  setup(props, { attrs, emit, expose }) {
    const el = ref(null)
    const grid = shallowRef(null)
    const config = () => {
      const o = { ...props.options }
      for (const [k, v] of Object.entries(attrs)) {
        if (k === 'class' || k === 'style' || (/^on[A-Z]/.test(k) && k !== 'onSave')) continue
        o[camel(k)] = v === '' ? true : v
      }
      if (props.data) o.data = toRaw(props.data)
      if (props.columns) o.columns = toRaw(props.columns)
      return o
    }
    onMounted(() => {
      const g = (grid.value = new Grid(el.value, config()))
      g.on('change', (changes, source) => emit('change', changes, source))
      g.on('select', (range) => emit('select', range))
      g.on('saved', (payload, response) => emit('saved', payload, response))
      g.on('saveError', (error, payload) => emit('save-error', error, payload))
      emit('ready', g)
    })
    watch(() => props.data, (data) => grid.value?.update({ data: toRaw(data) }))
    watch(() => props.columns, (columns) => grid.value?.update({ columns: toRaw(columns) }))
    watch(() => props.options, (o) => grid.value?.update({ ...o }), { deep: true })
    onBeforeUnmount(() => grid.value?.destroy())
    expose({ grid, save: (force) => grid.value?.save(force) })
    return () => h('div', { ref: el, class: attrs.class, style: attrs.style })
  },
})

export default NativeSheet
