# JavaScript

Use `@nativesheet/core` with any framework (Svelte, Angular, Solid, jQuery...) or none.

```sh
npm install @nativesheet/core
```

```js
import { createSheet } from '@nativesheet/core'

const grid = createSheet(document.getElementById('grid'), {
  data: [
    ['Q1', 1200, 900, '=B1-C1'],
    ['Q2', 1500, 1100, '=B2-C2'],
  ],
  columns: [{ title: 'Quarter' }, { title: 'Revenue', type: 'numeric' }, { title: 'Cost', type: 'numeric' }, { title: 'Profit', type: 'numeric' }],
  height: 300,
})

grid.on('change', (changes, source) => console.log(changes, source))
grid.setCell(0, 1, 1300)
grid.getValue(0, 3) // 400
grid.sort(3, 'desc')
grid.destroy()
```

`createSheet(el, options)` is the same as `new NativeSheet(el, options)`.

## Smaller bundle

`@nativesheet/core` includes the formula engine. If you don't need formulas, import the lite
entry and add only the plugins you want:

```js
import { NativeSheet } from '@nativesheet/core/lite'
import { history } from '@nativesheet/core/plugins/history'
import { clipboard } from '@nativesheet/core/plugins/clipboard'

const grid = new NativeSheet('#grid', { data, plugins: [history, clipboard] })
```
