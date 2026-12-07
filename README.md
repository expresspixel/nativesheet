# NativeSheet

An open-source spreadsheet datagrid for the web. Excel-style formulas, 100k+ rows, copy/paste with Excel,
undo/redo, validation. Works in plain HTML with one script tag, and in React and Vue. Plain JavaScript, MIT licensed.

```html
<script src="https://unpkg.com/@nativesheet/element"></script>

<native-sheet>
  <script type="application/json">
    { "data": [["Apples", 3, 0.5, "=B1*C1"], ["Pears", 2, 0.75, "=B2*C2"], ["Total", "", "", "=SUM(D1:D2)"]] }
  </script>
</native-sheet>
```

```jsx
import { NativeSheet } from '@nativesheet/react'
<NativeSheet data={rows} columns={columns} height={400} onChange={save} />
```

```vue
<script setup>import { NativeSheet } from '@nativesheet/vue'</script>
<template><NativeSheet :data="rows" :columns="columns" :height="400" @change="save" /></template>
```

Saving is one attribute: `<native-sheet src="/sheet.json" save-url="/save.php">` sends `{ data, changes }`
as JSON after each edit. Or `persist="name"` to keep it in the browser, or `onSave` in React/Vue.

## Packages

| Package | |
| --- | --- |
| [`@nativesheet/core`](packages/core) | Grid engine and built-in plugins (formulas, history, clipboard, validation, save). Plain ES modules. |
| [`@nativesheet/element`](packages/element) | `<native-sheet>` Web Component and the CDN bundle. |
| [`@nativesheet/react`](packages/react) | React component. |
| [`@nativesheet/vue`](packages/vue) | Vue 3 component. |

## How it's built

Small on purpose: about 1,400 lines of our own JavaScript (comments included), with the heavy lifting done by MIT/Apache-2.0 libraries.

- **[TanStack Table](https://tanstack.com/table)** (MIT): sorting and filtering
- **[TanStack Virtual](https://tanstack.com/virtual)** (MIT): row and column virtualization
- **[fast-formula-parser](https://github.com/LesterLyu/fast-formula-parser)** (MIT) + **[Formula.js](https://formulajs.info)** (MIT): ~400 Excel functions. Our own dependency graph recalculates only what changed.

```
packages/core/src/
  grid.js            the grid: data, rendering, selection, keyboard, editing, hooks
  types.js           cell types (text, numeric, checkbox, dropdown, date)
  style.js           default theme (CSS variables)
  plugins/           formulas, history, clipboard, validation, save
packages/element/    <native-sheet> + Vite build for the CDN bundle
packages/react/      React wrapper
packages/vue/        Vue wrapper
docs/                VitePress docs with live demos
examples/html/       plain HTML example (open index.html or standalone.html)
site/                landing page with a live demo (site/standalone.html is one file)
tests/               Vitest
```

## Develop

```sh
pnpm install
pnpm test          # Vitest
pnpm build         # CDN bundle -> packages/element/dist
pnpm docs:dev      # docs at http://localhost:5173
```

Packages ship their `src/` folder as-is (no build step), so what you read is what runs.

## Extend it

```js
const negativeRed = (grid) => grid.on('cell', (el, { value }) => value < 0 && (el.style.color = 'red'))
createSheet('#grid', { data, plugins: [negativeRed] })
```

See [docs/guide/plugins.md](docs/guide/plugins.md) for hooks and examples.

## License

MIT. Every runtime dependency is MIT or Apache-2.0; nothing is GPL.
