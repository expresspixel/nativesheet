# Getting started

NativeSheet is a spreadsheet-style datagrid: click to select, type to edit, use formulas,
copy and paste with Excel or Google Sheets. It's plain JavaScript, MIT licensed, and every
dependency is MIT or Apache-2.0.

<Demo />

## Plain HTML (no build step)

This is the quickest way to start. Add one script tag, then put a `<native-sheet>` tag
wherever you want a grid and describe it with JSON:

```html
<script src="https://cdn.jsdelivr.net/npm/@nativesheet/element@0"></script>

<native-sheet>
  <script type="application/json">
    {
      "columns": [
        { "title": "Item" },
        { "title": "Qty", "type": "numeric" },
        { "title": "Price", "type": "numeric" },
        { "title": "Total", "type": "numeric" }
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

That's it. See [Plain HTML](./html) for other ways to pass data (attributes, a JSON URL, JavaScript).

## With a bundler

```sh
npm install @nativesheet/react   # React
npm install @nativesheet/vue     # Vue 3
npm install @nativesheet/core    # plain JavaScript / any framework
npm install @nativesheet/element # <native-sheet> Web Component via npm
```

::: code-group

```jsx [React]
import { NativeSheet } from '@nativesheet/react'

export default function App() {
  const [rows] = useState([[1, 2, '=A1+B1']])
  return <NativeSheet data={rows} height={300} onChange={(changes) => console.log(changes)} />
}
```

```vue [Vue]
<script setup>
import { NativeSheet } from '@nativesheet/vue'
const rows = [[1, 2, '=A1+B1']]
</script>

<template>
  <NativeSheet :data="rows" :height="300" @change="console.log" />
</template>
```

```js [JavaScript]
import { createSheet } from '@nativesheet/core'

const grid = createSheet('#grid', { data: [[1, 2, '=A1+B1']], height: 300 })
grid.on('change', (changes) => console.log(changes))
```

:::

The same options work everywhere: `data`, `columns`, `height`, `readOnly`, `formulas` and the rest are listed in the [API](/api).

## Packages

| Package | What it is |
| --- | --- |
| `@nativesheet/core` | The grid engine and built-in plugins. Plain ES modules, no framework. |
| `@nativesheet/element` | The `<native-sheet>` tag, plus the CDN bundle (`dist/nativesheet.umd.js`). |
| `@nativesheet/react` | `<NativeSheet>` for React 17+. |
| `@nativesheet/vue` | `<NativeSheet>` for Vue 3. |

## Built on

- [TanStack Table](https://tanstack.com/table) (MIT) for sorting and filtering
- [TanStack Virtual](https://tanstack.com/virtual) (MIT) for row and column virtualization
- [fast-formula-parser](https://github.com/LesterLyu/fast-formula-parser) (MIT) and [Formula.js](https://formulajs.info) (MIT) for formulas
