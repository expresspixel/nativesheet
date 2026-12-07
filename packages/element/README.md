# @nativesheet/element

The `<native-sheet>` Web Component: a spreadsheet datagrid for any HTML page, configured with JSON.
Part of [NativeSheet](https://github.com/nativesheet/nativesheet).

![NativeSheet](https://raw.githubusercontent.com/nativesheet/nativesheet/main/docs/public/screenshot.png)

## CDN

```html
<script src="https://unpkg.com/@nativesheet/element"></script>

<native-sheet save-url="/save.php">
  <script type="application/json">
    { "data": [["Apples", 3, 0.5, "=B1*C1"], ["Pears", 2, 0.75, "=B2*C2"]] }
  </script>
</native-sheet>
```

Also on jsDelivr: `https://cdn.jsdelivr.net/npm/@nativesheet/element`. The bundle includes everything
and exposes `window.NativeSheet` (`NativeSheet.createSheet(el, options)`).

## npm

```sh
npm install @nativesheet/element
```

```js
import '@nativesheet/element' // registers <native-sheet>
```

## Configuring

- Inline `<script type="application/json">` with any options (an array is used as `data`).
- `data`, `columns`, `options` attributes take JSON. Other attributes become options: `height="300"`, `read-only`, `row-headers="false"`, `save-url="/save"`.
- `src="/sheet.json"` loads data or options from a URL.
- Properties: `el.data`, `el.columns`, `el.options`, `el.grid` (full API), `el.save()`.
- Events: `ready`, `change`, `select`, `saved`, `save-error`.

Full docs: [github.com/nativesheet/nativesheet](https://github.com/nativesheet/nativesheet). MIT licensed.
