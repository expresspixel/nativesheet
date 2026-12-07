# NativeSheet

A fast, open-source spreadsheet datagrid for the web. Click a cell and type, use Excel formulas,
copy and paste with Excel or Google Sheets, undo, sort, filter, validate, and scroll through 100,000+ rows.
Drop it into plain HTML with one script tag, or use it from Vue, React or any JavaScript app.

Plain JavaScript, no framework required, MIT licensed.

**[Live demo](https://expresspixel.github.io/nativesheet/)** · [Docs](https://expresspixel.github.io/nativesheet/docs/)

![NativeSheet: a budget sheet with formulas, a formula bar, checkboxes and dropdowns](docs/public/screenshot.png)

## Quick start: plain HTML

Add the script, then put a `<native-sheet>` tag on the page with your data as JSON.
Values that start with `=` are formulas.

```html
<script src="https://cdn.jsdelivr.net/npm/nativesheet@0"></script>

<native-sheet>
  <script type="application/json">
    {
      "columns": [
        { "title": "Item" },
        { "title": "Qty", "type": "numeric" },
        { "title": "Price", "type": "numeric", "format": { "style": "currency", "currency": "USD" } },
        { "title": "Total", "type": "numeric", "format": { "style": "currency", "currency": "USD" } }
      ],
      "data": [
        ["Apples", 3, 0.5, "=B1*C1"],
        ["Pears", 2, 0.75, "=B2*C2"],
        ["Total", "", "", "=SUM(D1:D2)"]
      ]
    }
  </script>
</native-sheet>
```

jsDelivr is the main CDN; unpkg works too: `https://unpkg.com/nativesheet@0`. `@0` keeps you on the latest 0.x release; pin an exact version such as `@0.1.0` for production.

No build step. Other ways to pass data:

```html
<!-- JSON attributes; object keys become columns -->
<native-sheet data='[{"name": "Ada", "age": 36}, {"name": "Linus", "age": 54}]'></native-sheet>

<!-- Load JSON from a URL -->
<native-sheet src="/sheet.json"></native-sheet>

<!-- Any option works as an attribute -->
<native-sheet height="300" read-only row-headers="false">...</native-sheet>
```

## Vue

```sh
npm install @nativesheet/vue
```

```vue
<script setup>
import { NativeSheet } from '@nativesheet/vue'
const rows = [['Rent', 1200], ['Food', 450], ['Total', '=SUM(B1:B2)']]
const columns = [{ title: 'Expense' }, { title: 'Amount', type: 'numeric' }]
</script>

<template>
  <NativeSheet :data="rows" :columns="columns" :height="300" @change="(changes) => console.log(changes)" />
</template>
```

## React

```sh
npm install @nativesheet/react
```

```jsx
import { useState } from 'react'
import { NativeSheet } from '@nativesheet/react'

export default function Budget() {
  const [rows] = useState([['Rent', 1200], ['Food', 450], ['Total', '=SUM(B1:B2)']])
  return <NativeSheet data={rows} height={300} onChange={(changes) => console.log(changes)} />
}
```

## Plain JavaScript (Svelte, Angular, anything)

```sh
npm install @nativesheet/core
```

```js
import { createSheet } from '@nativesheet/core'

const grid = createSheet('#grid', { data: [[1, 2, '=A1+B1']], height: 300 })
grid.on('change', (changes) => console.log(changes))
```

## Saving changes

One attribute. After each edit the sheet POSTs `{ data, changes }` as JSON:

```html
<native-sheet src="/sheet.json" save-url="/save.php"></native-sheet>
```

```php
<?php // save.php: the smallest server that works
file_put_contents('sheet.json', file_get_contents('php://input'));
```

Use `save-mode="manual"` to save only on `sheet.save()` or Ctrl+S, or pass `onSave` in Vue/React/JS to save
your own way. Failed saves keep the edits and retry. See [docs/guide/saving.md](docs/guide/saving.md).

## Features

- **Formulas**: about 400 Excel functions (`SUM`, `IF`, `VLOOKUP`, `INDEX`/`MATCH`, `PMT`, `TEXT`...), recalculated only where needed, with Excel-style errors and cycle detection. Add your own functions.
- **Cell types**: text, numeric (with `Intl` currency/percent formats), checkbox, dropdown, date, or your own.
- **Editing**: keyboard navigation, type to overwrite, drag to select, fill a range by pasting one value, undo/redo.
- **Clipboard**: copy, cut and paste with Excel, Google Sheets and Numbers.
- **Sorting and filtering** (TanStack Table), resizable columns, read-only cells.
- **Validation**: `required`, `email`, `numeric`, regex or a function; highlight or reject.
- **Fast**: rows and columns are virtualized (TanStack Virtual), so only visible cells are drawn.
- **Themable** with CSS variables, including dark mode.

## Plugins

Formulas, undo/redo, clipboard, validation and saving are plugins, switched with options
(`formulas: false`). Writing your own takes a few lines:

```js
const negativeRed = (grid) =>
  grid.on('cell', (el, { value }) => { if (value < 0) el.style.color = 'red' })

createSheet('#grid', { data, plugins: [negativeRed] })
```

Hooks: `value`, `beforeChange`, `change`, `cell`, `keydown`, `select`, `sort`, `saved` and more.
See [docs/guide/plugins.md](docs/guide/plugins.md).

## Packages

| Package | |
| --- | --- |
| [`nativesheet`](packages/nativesheet) | `<native-sheet>` Web Component and the CDN bundle |
| [`@nativesheet/vue`](packages/vue) | Vue 3 component |
| [`@nativesheet/react`](packages/react) | React component (17, 18, 19) |
| [`@nativesheet/core`](packages/core) | The grid engine and built-in plugins, no framework |

## Documentation

The docs live in [`docs/`](docs) (VitePress, with live demos). Run `pnpm docs:dev` to browse them locally.
A landing page with a live demo is in [`site/`](site); open `site/standalone.html` in a browser.

## Built on

Small on purpose: about 1,500 lines of our own JavaScript. The heavy lifting is done by
[TanStack Table](https://tanstack.com/table) and [TanStack Virtual](https://tanstack.com/virtual) (MIT),
[fast-formula-parser](https://github.com/LesterLyu/fast-formula-parser) (MIT) and [Formula.js](https://formulajs.info) (MIT).
Every runtime dependency is MIT or Apache-2.0.

## Browser support

Current Chrome, Edge, Firefox and Safari, desktop and mobile.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
