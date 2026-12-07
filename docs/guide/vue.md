# Vue

```sh
npm install @nativesheet/vue
```

```vue
<script setup>
import { ref } from 'vue'
import { NativeSheet } from '@nativesheet/vue'

const rows = ref([
  ['Rent', 1200],
  ['Food', 450],
  ['Total', '=SUM(B1:B2)'],
])
const columns = [{ title: 'Expense' }, { title: 'Amount', type: 'numeric' }]
const sheet = ref()

function onChange(changes, source) {
  console.log(changes, source)
}
</script>

<template>
  <NativeSheet ref="sheet" :data="rows" :columns="columns" :height="300" formulas @change="onChange" />
  <button @click="sheet.grid.undo()">Undo</button>
</template>
```

- `data`, `columns` and `options` are props. Any other attribute is an option too:
  `row-headers="false"`, `:read-only="true"`, or a bare `formulas` for `true`.
- Events: `@change(changes, source)`, `@select(range)`, `@ready(grid)`.
- The template ref exposes `grid`, the instance with the full [API](/api#methods).

::: tip Reactivity
The grid writes to the raw array (not the reactive proxy) for speed, so listen to `@change`
if you need to react to edits. Assigning a new array to `rows.value` reloads the grid.
:::

Nuxt: wrap it in `<ClientOnly>`, since the grid needs the browser.
