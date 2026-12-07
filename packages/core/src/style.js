/** Default theme. Override the CSS variables to restyle (see docs/guide/theming). */
export const css = `
native-sheet{display:block}
.ns-root{position:relative;overflow:hidden;box-sizing:border-box;font:var(--ns-font,13px/1.2 system-ui,-apple-system,Segoe UI,Roboto,sans-serif);color:var(--ns-color,#1f2328);background:var(--ns-bg,#fff);border:1px solid var(--ns-border,#d0d7de);border-radius:var(--ns-radius,4px)}
.ns-root *{box-sizing:border-box}
.ns-viewport{position:absolute;inset:0;overflow:auto}
.ns-spacer{position:relative;min-height:100%}
.ns-header{position:sticky;top:0;z-index:3;background:var(--ns-head-bg,#f6f8fa)}
.ns-corner{position:sticky;left:0;z-index:2;background:var(--ns-head-bg,#f6f8fa);border-right:1px solid var(--ns-grid,#e1e4e8);border-bottom:1px solid var(--ns-grid,#e1e4e8)}
.ns-hcells,.ns-body{position:absolute;left:0;top:0}
.ns-rowhead{position:sticky;left:0;z-index:2;background:var(--ns-head-bg,#f6f8fa)}
.ns-cell,.ns-hcell,.ns-rcell{position:absolute;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;padding:0 6px;border-right:1px solid var(--ns-grid,#e1e4e8);border-bottom:1px solid var(--ns-grid,#e1e4e8)}
.ns-hcell,.ns-rcell{text-align:center;user-select:none;color:var(--ns-head-color,#57606a);font-weight:500}
.ns-hcell{cursor:pointer}
.ns-hcell::before{content:'';position:absolute;right:0;top:0;width:6px;height:100%;cursor:col-resize}
.ns-hcell[data-sort=asc]::after{content:' \\25B2';font-size:9px}
.ns-hcell[data-sort=desc]::after{content:' \\25BC';font-size:9px}
.ns-hl{background:var(--ns-head-hl,#dde5ee);color:var(--ns-color,#1f2328)}
.ns-cell{background:var(--ns-bg,#fff);cursor:cell}
.ns-num{text-align:right}
.ns-check{text-align:center;cursor:pointer;font-size:15px}
.ns-drop::after{content:'\\25BE';position:absolute;right:5px;color:#8c959f}
.ns-ro{color:var(--ns-ro-color,#6e7781)}
.ns-sel{background:var(--ns-sel,#e7f0fd)}
.ns-active{box-shadow:inset 0 0 0 2px var(--ns-accent,#1a73e8)}
.ns-error{color:var(--ns-error,#cf222e)}
.ns-invalid{background:var(--ns-invalid,#ffebe9)}
.ns-editor{position:absolute;z-index:4;font:inherit;color:inherit;padding:0 5px;margin:0;border:2px solid var(--ns-accent,#1a73e8);outline:none;background:var(--ns-bg,#fff);box-shadow:0 2px 6px rgba(0,0,0,.15)}
.ns-focus{position:absolute;left:0;top:0;width:1px;height:1px;opacity:0;padding:0;border:0;resize:none;overflow:hidden;pointer-events:none}
`

/** Add the default stylesheet to the page once. Pass `injectStyles: false` to opt out. */
export function injectStyles(doc = globalThis.document) {
  if (!doc || doc.getElementById('nativesheet-style')) return
  const el = doc.createElement('style')
  el.id = 'nativesheet-style'
  el.textContent = css
  doc.head.append(el)
}
