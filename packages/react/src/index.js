import { createElement, forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { NativeSheet as Grid } from '@nativesheet/core'

/**
 * <NativeSheet data={rows} columns={cols} height={400} onChange={(changes, source) => {}} />
 *
 * Every grid option is a prop. `ref` gives you the NativeSheet instance.
 * The data array is edited in place; keep it stable (useState/useMemo) so the grid does not reload.
 */
export const NativeSheet = forwardRef(function NativeSheet(props, ref) {
  const { className, style, onChange, onSelect, onReady, onSaved, onSaveError, ...options } = props
  const el = useRef(null)
  const grid = useRef(null)
  const latest = useRef(props)
  const prev = useRef(options)
  latest.current = props

  useLayoutEffect(() => {
    const g = (grid.current = new Grid(el.current, prev.current))
    g.on('change', (...a) => latest.current.onChange?.(...a))
    g.on('select', (...a) => latest.current.onSelect?.(...a))
    g.on('saved', (...a) => latest.current.onSaved?.(...a))
    g.on('saveError', (...a) => latest.current.onSaveError?.(...a))
    latest.current.onReady?.(g)
    return () => {
      g.destroy()
      grid.current = null
    }
  }, [])

  useImperativeHandle(ref, () => grid.current, [])

  useEffect(() => {
    const changed = {}
    for (const k of new Set([...Object.keys(options), ...Object.keys(prev.current)]))
      if (options[k] !== prev.current[k]) changed[k] = options[k]
    prev.current = options
    if (Object.keys(changed).length) grid.current?.update(changed)
  })

  return createElement('div', { ref: el, className, style })
})

export default NativeSheet
