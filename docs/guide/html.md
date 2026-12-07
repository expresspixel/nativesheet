# Plain HTML

Load the bundle once per page:

```html
<script src="https://cdn.jsdelivr.net/npm/@nativesheet/element@0"></script>
<!-- or unpkg: https://unpkg.com/@nativesheet/element@0 -->
<!-- production: pin an exact version, e.g. @nativesheet/element@0.1.0 -->
<!-- or self-host: node_modules/@nativesheet/element/dist/nativesheet.umd.js -->
```

It registers the `<native-sheet>` tag and exposes `window.NativeSheet`.

## 1. Inline JSON (recommended)

Put a `<script type="application/json">` inside the tag. Any [option](/api#options) can go in it.

```html
<native-sheet>
  <script type="application/json">
    {
      "height": 300,
      "columns": [
        { "title": "Name" },
        { "title": "Email", "validator": "email" },
        { "title": "Active", "type": "checkbox" }
      ],
      "data": [
        ["Ada", "ada@example.com", true],
        ["Linus", "linus@example.com", false]
      ]
    }
  </script>
</native-sheet>
```

If the JSON is just an array, it's used as `data`:

```html
<native-sheet>
  <script type="application/json">[[1, 2, "=A1+B1"], [3, 4, "=A2+B2"]]</script>
</native-sheet>
```

## 2. Attributes

`data`, `columns` and `options` take JSON. Every other attribute becomes an option, with
dashes turned into camelCase. A bare attribute means `true`.

```html
<native-sheet
  height="250"
  row-headers="false"
  read-only
  data='[{"name": "Ada", "age": 36}, {"name": "Linus", "age": 54}]'
  columns='[{"key": "name", "title": "Name"}, {"key": "age", "title": "Age", "type": "numeric"}]'>
</native-sheet>
```

Objects in `data` use their keys as columns automatically, so `columns` is optional.

## 3. Load JSON from a URL

```html
<native-sheet src="/api/products.json" height="400"></native-sheet>
```

The response can be an array (used as `data`) or a full options object.

## 4. JavaScript

```html
<native-sheet id="sheet"></native-sheet>
<script>
  const el = document.getElementById('sheet')
  el.data = [[1, 2], [3, 4]]          // set data any time
  el.addEventListener('change', (e) => console.log(e.detail.changes, e.detail.source))
  el.addEventListener('ready', () => {
    el.grid.setCell(0, 0, 42)          // el.grid is the full API
  })
</script>
```

Or skip the tag and mount into any element:

```html
<div id="grid"></div>
<script>
  const grid = NativeSheet.createSheet('#grid', { data: [[1, 2, '=A1*B1']], height: 300 })
</script>
```

## Events

| Event | `event.detail` |
| --- | --- |
| `ready` | the grid instance |
| `change` | `{ changes: [{ row, col, old, value }], source }` |
| `select` | `{ r1, c1, r2, c2 }` |

## Saving

Add `save-url` and edits are sent to your server as JSON automatically. See [Saving changes](./saving).

```html
<native-sheet src="/sheet.json" save-url="/save.php"></native-sheet>
```

## Getting the data back

The grid edits your data array in place, so `el.data` (or `el.grid.getData()`) is always current.
For computed formula results use `el.grid.getValue(row, col)`.

```html
<button onclick="save()">Save</button>
<script>
  function save() {
    fetch('/api/save', { method: 'POST', body: JSON.stringify(document.getElementById('sheet').data) })
  }
</script>
```
