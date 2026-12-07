# nativesheet

The `<native-sheet>` Web Component: a spreadsheet datagrid for any HTML page, configured with JSON.
Part of [NativeSheet](https://github.com/expresspixel/nativesheet).

![NativeSheet](https://raw.githubusercontent.com/expresspixel/nativesheet/main/docs/public/screenshot.png)

## CDN

```html
<script src="https://cdn.jsdelivr.net/npm/nativesheet@0.1.0"></script>

<native-sheet save-url="/save.php">
  <script type="application/json">
    { "data": [["Apples", 3, 0.5, "=B1*C1"], ["Pears", 2, 0.75, "=B2*C2"]] }
  </script>
</native-sheet>
```

Also on unpkg: `https://unpkg.com/nativesheet@0.1.0`. Use `@0` instead for the latest 0.x release. The bundle includes everything
and exposes `window.NativeSheet` (`NativeSheet.createSheet(el, options)`).

## npm

```sh
npm install nativesheet
```

```js
import 'nativesheet' // registers <native-sheet>
import { createSheet } from 'nativesheet' // the full JS API is exported too
```

## Configuring

- Inline `<script type="application/json">` with any options (an array is used as `data`).
- `data`, `columns`, `options` attributes take JSON. Other attributes become options: `height="300"`, `read-only`, `row-headers="false"`, `save-url="/save"`.
- `src="/sheet.json"` loads data or options from a URL.
- Properties: `el.data`, `el.columns`, `el.options`, `el.grid` (full API), `el.save()`.
- Events: `ready`, `change`, `select`, `saved`, `save-error`.

Full docs: [github.com/expresspixel/nativesheet](https://github.com/expresspixel/nativesheet). MIT licensed.
