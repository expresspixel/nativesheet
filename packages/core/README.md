# @nativesheet/core

The framework-free engine of [NativeSheet](https://github.com/expresspixel/nativesheet): a fast spreadsheet datagrid
with Excel formulas, undo/redo, clipboard, validation and saving.

![NativeSheet](https://raw.githubusercontent.com/expresspixel/nativesheet/main/docs/public/screenshot.png)

```sh
npm install @nativesheet/core
```

```js
import { createSheet } from '@nativesheet/core'

const grid = createSheet('#grid', {
  data: [['Q1', 1200, 900, '=B1-C1']],
  columns: [{ title: 'Quarter' }, { title: 'Revenue', type: 'numeric' }, { title: 'Cost', type: 'numeric' }, { title: 'Profit', type: 'numeric' }],
  height: 300,
  saveUrl: '/api/sheet',
})
grid.on('change', (changes, source) => console.log(changes, source))
```

- `@nativesheet/core`: everything, including the formula engine.
- `@nativesheet/core/lite`: the grid alone; add plugins from `@nativesheet/core/plugins/*`.

Ships as plain ES modules (no build step). Using React, Vue or plain HTML? See
[@nativesheet/react](https://www.npmjs.com/package/@nativesheet/react),
[@nativesheet/vue](https://www.npmjs.com/package/@nativesheet/vue) and
[@nativesheet/element](https://www.npmjs.com/package/@nativesheet/element).

MIT licensed.
