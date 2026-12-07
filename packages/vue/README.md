# @nativesheet/vue

Vue 3 component for [NativeSheet](https://github.com/expresspixel/nativesheet), a spreadsheet datagrid with Excel formulas.

![NativeSheet](https://raw.githubusercontent.com/expresspixel/nativesheet/main/docs/public/screenshot.png)

```sh
npm install @nativesheet/vue
```

```vue
<script setup>
import { ref } from 'vue'
import { NativeSheet } from '@nativesheet/vue'

const rows = ref([['Rent', 1200], ['Food', 450], ['Total', '=SUM(B1:B2)']])
const sheet = ref()
</script>

<template>
  <NativeSheet ref="sheet" :data="rows" :height="300" save-url="/api/sheet" @change="(changes) => console.log(changes)" />
  <button @click="sheet.grid.undo()">Undo</button>
</template>
```

- `data`, `columns`, `options` are props; any other attribute is an option (`row-headers="false"`, `read-only`).
- Events: `@change`, `@select`, `@ready`, `@saved`, `@save-error`. Save your own way with `:on-save`.
- The template ref exposes `grid` and `save()`. In Nuxt, wrap it in `<ClientOnly>`.

Full docs: [github.com/expresspixel/nativesheet](https://github.com/expresspixel/nativesheet). MIT licensed.
