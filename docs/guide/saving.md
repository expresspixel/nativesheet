# Saving changes

Saving is built in. Pick the way that fits; each works the same in HTML, React, Vue and plain JavaScript.

## Send edits to your server

```html
<native-sheet src="/sheet.json" save-url="/save.php"></native-sheet>
```

A moment after each edit (800 ms, `save-delay`), the sheet POSTs JSON to `save-url`:

```json
{
  "data": [["Laptop", 5, 1299, "=B1*C1"]],
  "changes": [{ "row": 0, "col": 1, "key": 1, "old": 4, "value": 5 }]
}
```

`data` is the whole sheet; `changes` lists each edited cell once, with its first `old` and latest `value`.
`key` is the column's key (the property name for object rows). `src` loads the saved file back, because
the response format `{ data }` is also a valid options object.

The smallest server, in PHP:

```php
<?php // save.php
file_put_contents('sheet.json', file_get_contents('php://input'));
echo '{"ok": true}';
```

Node with Express:

```js
app.post('/save', express.json({ limit: '10mb' }), async (req, res) => {
  await db.saveSheet(req.body.data) // or apply req.body.changes
  res.json({ ok: true })
})
```

For big sheets send only the edits with `save-send="changes"` (rows added or removed also add `data`).

## Save with a button

```html
<native-sheet id="sheet" save-url="/save.php" save-mode="manual">...</native-sheet>
<button onclick="sheet.save()">Save</button>
<script>
  sheet.addEventListener('saved', (e) => console.log('saved', e.detail.response))
  sheet.addEventListener('save-error', (e) => console.error(e.detail.error))
</script>
```

In manual mode nothing is sent until `save()` is called or the user presses Ctrl+S / Cmd+S
(Ctrl+S works in auto mode too). Leaving the page with unsaved edits sends them and asks the browser to confirm.

## Keep it in the browser

```html
<native-sheet persist="my-budget">...</native-sheet>
```

The sheet is stored in `localStorage` under that name and restored on the next visit. `grid.clearPersisted()` forgets it.
`persist` can be combined with `save-url`.

## Your own save function

::: code-group

```jsx [React]
<NativeSheet data={rows} onSave={({ changes }) => api.patch('/sheet', changes)} onSaved={() => toast('Saved')} />
```

```vue [Vue]
<NativeSheet :data="rows" :on-save="({ changes }) => api.patch('/sheet', changes)" @saved="toast('Saved')" />
```

```js [JavaScript]
createSheet('#grid', { data, onSave: ({ data }) => fetch('/sheet', { method: 'PUT', body: JSON.stringify(data) }) })
```

:::

`onSave(payload, grid)` replaces the request. Return a promise; if it rejects, the edits are kept and retried on the next save.

## Options

| Option | Attribute | Default | Description |
| --- | --- | --- | --- |
| `saveUrl` | `save-url` | | Where to send the JSON. |
| `saveMode` | `save-mode` | `auto` | `auto` or `manual`. |
| `saveDelay` | `save-delay` | `800` | ms after the last edit (auto mode). |
| `saveMethod` | `save-method` | `POST` | `PUT`, `PATCH`... |
| `saveSend` | `save-send` | `both` | `both`, `data` or `changes`. |
| `saveHeaders` | `save-headers` | | Extra headers (JSON), e.g. `{"X-CSRF-Token": "..."}`. |
| `onSave` | | | Function instead of a URL. |
| `persist` | `persist` | | Keep in this browser under this name. |

Methods: `save(force?)` resolves to `true` when saved, `isDirty()`, `clearPersisted()`.
Events: `saving`, `saved` (payload, response), `saveError` (error, payload). On the HTML tag they are
`saved` and `save-error` DOM events, in Vue `@saved` and `@save-error`, in React `onSaved` and `onSaveError`.
