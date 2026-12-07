import { describe, it, expect } from 'vitest'
import '@nativesheet/element'
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import { createApp, h, nextTick } from 'vue'
import { NativeSheet as ReactSheet } from '@nativesheet/react'
import { NativeSheet as VueSheet } from '@nativesheet/vue'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe('<native-sheet>', () => {
  it('reads inline JSON and attributes', async () => {
    document.body.innerHTML = `<native-sheet height="200" row-headers="false">
      <script type="application/json">{ "data": [[1, 2, "=A1+B1"]], "columns": [{"title":"X"},{"title":"Y"},{"title":"Sum"}] }</script>
    </native-sheet>`
    const el = document.querySelector('native-sheet')
    await new Promise((r) => el.addEventListener('ready', r))
    expect(el.grid.getValue(0, 2)).toBe(3)
    expect(el.grid.opts.rowHeaders).toBe(false)
    expect(el.grid.root.style.height).toBe('200px')
    el.setAttribute('data', '[[5,5,"=A1*B1"]]')
    expect(el.grid.getValue(0, 2)).toBe(25)
  })

  it('accepts a JSON data attribute', async () => {
    document.body.innerHTML = `<native-sheet data='[{"a":1},{"a":2}]'></native-sheet>`
    const el = document.querySelector('native-sheet')
    await new Promise((r) => el.addEventListener('ready', r))
    expect(el.grid.columns[0].title).toBe('a')
    expect(el.data.length).toBe(2)
  })
})

describe('React', () => {
  it('mounts, exposes the grid and updates props', async () => {
    const host = document.body.appendChild(document.createElement('div'))
    const ref = { current: null }
    const root = createRoot(host)
    await act(() => root.render(createElement(ReactSheet, { ref, data: [[1, '=A1*2']], height: 200 })))
    expect(ref.current.getValue(0, 1)).toBe(2)
    await act(() => root.render(createElement(ReactSheet, { ref, data: [[4, '=A1*2']], height: 200 })))
    expect(ref.current.getValue(0, 1)).toBe(8)
    await act(() => root.unmount())
  })
})

describe('Vue', () => {
  it('mounts with props and attrs', async () => {
    const host = document.body.appendChild(document.createElement('div'))
    let grid
    createApp({ render: () => h(VueSheet, { data: [[3, '=A1+1']], 'row-headers': false, onReady: (g) => (grid = g) }) }).mount(host)
    await nextTick()
    expect(grid.getValue(0, 1)).toBe(4)
    expect(grid.opts.rowHeaders).toBe(false)
  })
})
