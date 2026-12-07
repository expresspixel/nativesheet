# API

## Options

Pass these to `createSheet(el, options)`, as React/Vue props, or as JSON / attributes on `<native-sheet>`.

| Option | Default | Description |
| --- | --- | --- |
| `data` | `[]` | Array of arrays or array of objects. Edited in place. |
| `columns` | auto | [Column definitions](/guide/columns#column-options). |
| `height` | `'auto'` | Number (px), any CSS size, or `'auto'` to fit the rows up to `maxHeight`. |
| `maxHeight` | `500` | Cap for `height: 'auto'`. |
| `minRows`, `minCols` | `0` | Pad with empty rows/columns (blank spreadsheets). |
| `rowHeight` | `28` | Pixels. |
| `colWidth` | `110` | Default column width. |
| `headerHeight` | `30` | |
| `rowHeaders` | `true` | Show row numbers. |
| `rowHeaderWidth` | `'auto'` | |
| `colHeaders` | `true` | Show column headers. |
| `readOnly` | `false` | |
| `sortable` | `true` | Click headers to sort. |
| `resizable` | `true` | Drag header edges to resize. |
| `overscan` | `4` | Extra rows/columns drawn outside the view. |
| `formulas`, `history`, `clipboard`, `validation` | `true` | Built-in [plugins](/guide/plugins); `false` or an options object. |
| `saveUrl`, `saveMode`, `onSave`, `persist`, ... | | [Saving](/guide/saving#options). |
| `plugins` | `[]` | Extra plugins: `[plugin]` or `[[plugin, options]]`. |
| `injectStyles` | `true` | Add the default stylesheet. |

## Methods

Row indexes are positions in your data array unless a method says "visual" (the order on screen after sorting/filtering).

| Method | Description |
| --- | --- |
| `getData()` | The data array. |
| `getValue(row, col)` | Computed value (formula result). |
| `getSourceValue(row, col)` | Stored value (formula text). |
| `getText(row, col)` | Formatted text shown in the cell. |
| `setCell(row, col, value, source?)` | Write one cell. |
| `setCells([[row, col, value], ...], source?)` | Write many cells as one undo step. |
| `update(options)` | Change options, e.g. `update({ data, height: 600 })`. |
| `insertRows(at?, count?)`, `removeRows(at, count?)` | |
| `sort(col, 'asc' \| 'desc' \| null)` | |
| `filter(col, text)`, `search(text)` | |
| `select(r, c, r2?, c2?)` | Select by visual rows. |
| `getRange()` | `{ r1, c1, r2, c2 }` (visual) or `null`. |
| `getSelectedData()` | 2D array of the selected values. |
| `clearSelection()` | |
| `toPhysicalRow(visualRow)`, `toVisualRow(row)` | Convert between screen order and data order. |
| `rowCount()` | Visible rows. |
| `scrollTo(visualRow, col)` | |
| `edit(initialText?)` | Open the editor on the active cell. |
| `focus()` | |
| `on(hook, fn)`, `off(hook, fn)`, `emit(hook, ...args)` | [Hooks](/guide/plugins#hooks). |
| `use(plugin, options?)` | Install a plugin. |
| `destroy()` | |

Added by plugins: `save()`, `isDirty()`, `clearPersisted()`, `undo()`, `redo()`, `canUndo()`, `canRedo()`, `paste(text)`, `evaluate(formula)`, `recalculate()`, `validate()`.

## Exports

```js
import {
  NativeSheet, createSheet,          // grid
  formulas, history, clipboard, validation, save, // plugins
  types, validators, isValid,        // extend cell types and validators
  toTSV, parseTSV, colName, css, injectStyles, FormulaError,
} from '@nativesheet/core'
```

`@nativesheet/core/lite` exports the grid without plugins. `@nativesheet/element` re-exports everything
above plus `NativeSheetElement`; the CDN bundle puts them on `window.NativeSheet`.
