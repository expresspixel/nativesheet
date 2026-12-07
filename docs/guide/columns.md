# Columns and cell types

## Data shapes

`data` can be an array of arrays or an array of objects.

```js
// arrays: columns are A, B, C...
data: [[1, 'a'], [2, 'b']]

// objects: each column has a key
data: [{ id: 1, name: 'a' }],
columns: [{ key: 'id', title: 'ID' }, { key: 'name', title: 'Name' }]
```

Leave out `columns` and they're generated: letters for arrays, the keys of the first row for objects.
For an empty spreadsheet, use `minRows` and `minCols`:

```js
createSheet('#grid', { minRows: 100, minCols: 26 })
```

## Column options

| Option | Type | Description |
| --- | --- | --- |
| `key` | string or number | Object property, or array index. Defaults to the column index. |
| `title` | string | Header text. Defaults to the key or the column letter. |
| `type` | string | `text` (default), `numeric`, `checkbox`, `dropdown`, `date`, or your own. |
| `width` | number | Pixels. Users can drag the header edge to resize. |
| `readOnly` | boolean or `(row) => boolean` | Block editing for the column, or per row. |
| `source` | array | Options for `dropdown` columns. |
| `strict` | boolean | Dropdowns only accept values from `source`. |
| `format` | object | [`Intl.NumberFormat`](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat) options for `numeric`, e.g. `{ "style": "currency", "currency": "EUR" }`. |
| `locale` | string | Locale for `format`, e.g. `de-DE`. |
| `validator` | string, RegExp or function | See [validation](./plugins#validation). |
| `renderer` | `(el, value, ctx) => void` | Draw the cell yourself. |
| `className` | string | Extra CSS class on every cell in the column. |
| `sortingFn`, `filterFn` | string or function | Passed to TanStack Table. |

## Types

```json
{ "columns": [
  { "title": "Name" },
  { "title": "Price", "type": "numeric", "format": { "style": "currency", "currency": "USD" } },
  { "title": "In stock", "type": "checkbox" },
  { "title": "Size", "type": "dropdown", "source": ["S", "M", "L"] },
  { "title": "Shipped", "type": "date" }
] }
```

## Custom renderer

```js
{
  title: 'Progress',
  renderer(el, value) {
    el.innerHTML = `<div style="background:#4ade80;height:8px;width:${value}%"></div>`
  },
}
```

`ctx` holds `{ row, col, visualRow, value, column, grid }`. Escape user text if you use `innerHTML`.

## Custom types

Types live in a plain object you can extend:

```js
import { types } from '@nativesheet/core'

types.percent = {
  className: 'ns-num',
  parse: (v) => (typeof v === 'string' ? parseFloat(v) / 100 : v),
  format: (v) => (typeof v === 'number' ? (v * 100).toFixed(1) + '%' : v),
}

createSheet('#grid', { columns: [{ type: 'percent' }], data: [[0.25]] })
```

A type can define `parse`, `format`, `editor` (`text`, `select`, `date`), `className` and `toggle`.

## Sorting and filtering

Click a header to sort (ascending, descending, off). From code:

```js
grid.sort(2, 'desc')     // column index, 'asc' | 'desc' | null
grid.filter(0, 'apple')  // rows where column 0 contains "apple"
grid.search('london')    // rows where any cell contains "london"
```

Sorting and filtering only change what's displayed. Your data and formula references stay put.
Row headers show the original row number, so `A5` always means the 5th row of your data.
