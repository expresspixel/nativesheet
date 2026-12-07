# Plugins

Everything beyond the basic grid is a plugin. Five are built in and switched on by default:

| Plugin | Option | Adds |
| --- | --- | --- |
| formulas | `formulas: true \| { functions, sheet }` | Excel formulas, `grid.evaluate()`, `grid.recalculate()` |
| history | `history: true \| { limit: 100 }` | Undo/redo, `grid.undo()`, `grid.redo()` |
| clipboard | `clipboard: true` | Copy, cut, paste, `grid.paste(text)` |
| validation | `validation: true \| { mode: 'mark' \| 'reject' }` | Invalid cell highlighting, `grid.validate()` |
| save | `saveUrl`, `saveMode`, `onSave`... | [Saving](./saving), `grid.save()` |

Turn one off with `false`, e.g. `{ formulas: false }`.

## Validation

```json
{ "columns": [
  { "title": "Email", "validator": "email" },
  { "title": "Code", "validator": "^[A-Z]{3}$" },
  { "title": "Age", "type": "numeric" },
  { "title": "Name", "validator": "required" }
] }
```

A validator is `'required'`, `'numeric'`, `'email'`, a regular expression (a RegExp, or a string like `"^[A-Z]{3}$"` in JSON),
or a function `(value, ctx) => boolean`. Numeric columns check for numbers automatically.
Invalid cells get the `ns-invalid` class. With `validation: { mode: 'reject' }` bad edits are refused and an
`invalid` event fires.

## Writing a plugin

A plugin is a function that receives the grid. Return a cleanup function if you add listeners.

```js
// Highlight negative numbers in red.
const negativeRed = (grid) =>
  grid.on('cell', (el, { value }) => {
    if (typeof value === 'number' && value < 0) el.style.color = 'red'
  })

createSheet('#grid', { data, plugins: [negativeRed] })
// or later: grid.use(negativeRed)
```

Plugins can also be objects with a name and options:

```js
export const autosave = {
  name: 'autosave',
  install(grid, { url, delay = 1000 } = {}) {
    let timer
    const off = grid.on('change', () => {
      clearTimeout(timer)
      timer = setTimeout(() => fetch(url, { method: 'POST', body: JSON.stringify(grid.getData()) }), delay)
    })
    return () => (off(), clearTimeout(timer))
  },
}

grid.use(autosave, { url: '/api/sheet' })
// or: createSheet('#grid', { plugins: [[autosave, { url: '/api/sheet' }]] })
```

Register it to switch it on with an option, like the built-ins:

```js
import { NativeSheet } from '@nativesheet/core'
NativeSheet.register(autosave)
createSheet('#grid', { autosave: { url: '/api/sheet' } })
```

## Hooks

`grid.on(name, fn)` returns a function that removes the listener.

| Hook | Arguments | Return |
| --- | --- | --- |
| `value` | `(value, row, col)` | A new value to show and use in formulas, or `undefined` |
| `beforeChange` | `(changes, source)` | A new list of changes, or `false` to cancel |
| `change` | `(changes, source)` | |
| `cell` | `(el, { row, col, visualRow, value, column, grid })` | Style or decorate the cell |
| `keydown` | `(event)` | Call `event.preventDefault()` to stop the default action |
| `select` | `({ r1, c1, r2, c2 })` | |
| `sort` | `(sorting)` | |
| `editStart`, `editEnd` | `({ el, row, col })` | |
| `columnResize` | `(col, width)` | |
| `render` | | After each paint |
| `reset` | | Data or rows were replaced |
| `destroy` | | |

`source` tells you where a change came from: `edit`, `paste`, `cut`, `clear`, `undo`, `redo`, or `api` (your code).
