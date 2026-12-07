# Theming

The grid is styled with CSS variables. Set them on the grid or any parent:

```css
native-sheet, .my-grid {
  --ns-font: 14px/1.2 Inter, sans-serif;
  --ns-accent: #7c3aed;     /* active cell and editor border */
  --ns-sel: #f3e8ff;        /* selected range */
  --ns-head-bg: #faf5ff;
}
```

| Variable | Default |
| --- | --- |
| `--ns-font` | `13px/1.2 system-ui` |
| `--ns-color` | `#1f2328` |
| `--ns-bg` | `#fff` |
| `--ns-border` | `#d0d7de` (outer border) |
| `--ns-grid` | `#e1e4e8` (cell lines) |
| `--ns-radius` | `4px` |
| `--ns-head-bg`, `--ns-head-color`, `--ns-head-hl` | header colors |
| `--ns-accent` | `#1a73e8` |
| `--ns-sel` | `#e7f0fd` |
| `--ns-ro-color` | `#6e7781` (read-only text) |
| `--ns-error`, `--ns-invalid` | formula error text, invalid cell background |

## Dark mode

```css
@media (prefers-color-scheme: dark) {
  native-sheet {
    --ns-bg: #0d1117; --ns-color: #e6edf3; --ns-border: #30363d; --ns-grid: #21262d;
    --ns-head-bg: #161b22; --ns-head-color: #8b949e; --ns-head-hl: #1f2937; --ns-sel: #1c2d4a;
  }
}
```

## Classes

Cells use `.ns-cell`, plus `.ns-sel`, `.ns-active`, `.ns-ro`, `.ns-error`, `.ns-invalid`, `.ns-num`, `.ns-check`.
Headers are `.ns-hcell` and `.ns-rcell`. To ship your own stylesheet instead of the built-in one, pass `injectStyles: false`
and copy `css` from `@nativesheet/core`.

Sizes are options rather than CSS: `rowHeight`, `headerHeight`, `colWidth`, `rowHeaderWidth`.
