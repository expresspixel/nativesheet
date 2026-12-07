# Editing, keyboard and clipboard

## Mouse

- Click a cell to select it, drag or Shift+click to select a range.
- Click a row number to select the row. Click the top-left corner to select everything.
- Double-click to edit. Click a checkbox to toggle it.
- Click a header to sort. Drag the right edge of a header to resize.

## Keyboard

| Keys | Action |
| --- | --- |
| Arrows | Move |
| Shift + arrows | Extend the selection |
| Ctrl/Cmd + arrows | Jump to the edge |
| Tab / Shift+Tab | Move right / left |
| Enter or F2 | Edit the cell |
| Any letter or number | Start typing, replacing the value |
| Enter / Tab (while editing) | Save and move down / right |
| Escape (while editing) | Cancel |
| Delete / Backspace | Clear the selection |
| Space | Toggle checkboxes |
| Ctrl/Cmd + A | Select all |
| Ctrl/Cmd + C / X / V | Copy / cut / paste |
| Ctrl/Cmd + Z | Undo |
| Ctrl/Cmd + Y or Shift + Z | Redo |

## Clipboard

Copy and paste work with Excel, Google Sheets and Numbers (tab-separated text).
Pasting one value into a larger selection fills the whole selection. From code: `grid.paste('1\t2\n3\t4')`.

## Read-only

```js
createSheet('#grid', { readOnly: true })                       // whole grid
columns: [{ title: 'ID', readOnly: true }]                     // one column
columns: [{ title: 'Price', readOnly: (row) => row === 0 }]    // per row
```

Read-only applies to edits made by people (typing, paste, delete). `grid.setCell()` from your code still works.
