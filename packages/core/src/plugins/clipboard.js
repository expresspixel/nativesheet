/** Rows of values -> tab-separated text (what Excel and Google Sheets put on the clipboard). */
export const toTSV = (rows) =>
  rows
    .map((row) =>
      row
        .map((v) => {
          const s = v == null ? '' : String(v)
          return /[\t\n"]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
        })
        .join('\t'),
    )
    .join('\n')

/** Tab-separated text -> rows of strings. Handles quoted cells with tabs/newlines. */
export const parseTSV = (text) => {
  const rows = [[]]
  let cell = ''
  let quoted = false
  text = text.replace(/\r\n?/g, '\n').replace(/\n$/, '')
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') (cell += '"'), i++
      else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"' && cell === '') quoted = true
    else if (ch === '\t') rows[rows.length - 1].push(cell), (cell = '')
    else if (ch === '\n') rows[rows.length - 1].push(cell), rows.push([]), (cell = '')
    else cell += ch
  }
  rows[rows.length - 1].push(cell)
  return rows
}

/**
 * Copy, cut and paste with the system clipboard (Ctrl/Cmd+C, X, V).
 * Works with Excel and Google Sheets. Pasting one value into a larger selection fills it.
 */
export const clipboard = {
  name: 'clipboard',
  defaultEnabled: true,
  install(grid) {
    const t = grid.input
    const copy = (e, cut) => {
      if (grid.editing || !grid.sel) return
      e.preventDefault()
      e.clipboardData.setData('text/plain', toTSV(grid.getSelectedData()))
      if (cut) grid.clearSelection('cut')
    }
    const onCopy = (e) => copy(e, false)
    const onCut = (e) => copy(e, true)
    const onPaste = (e) => {
      if (grid.editing || !grid.sel) return
      e.preventDefault()
      grid.paste(e.clipboardData.getData('text/plain'))
    }
    /** Paste tab-separated text at the selection. */
    grid.paste = (text) => {
      const rows = parseTSV(text)
      const g = grid.getRange()
      const single = rows.length === 1 && rows[0].length === 1
      const h = single ? g.r2 - g.r1 + 1 : rows.length
      const w = single ? g.c2 - g.c1 + 1 : Math.max(...rows.map((r) => r.length))
      const changes = []
      for (let i = 0; i < h && g.r1 + i < grid.rowCount(); i++)
        for (let j = 0; j < w && g.c1 + j < grid.columns.length; j++) {
          const v = single ? rows[0][0] : rows[i][j]
          if (v !== undefined) changes.push([grid.toPhysicalRow(g.r1 + i), g.c1 + j, v])
        }
      grid.setCells(changes, 'paste')
      grid.select(g.r1, g.c1, Math.min(g.r1 + h, grid.rowCount()) - 1, Math.min(g.c1 + w, grid.columns.length) - 1)
    }
    // Some browsers only fire copy when the focused field has selected text.
    const prime = () => {
      if (!grid.editing) (t.value = ' '), t.select()
    }
    t.addEventListener('copy', onCopy)
    t.addEventListener('cut', onCut)
    t.addEventListener('paste', onPaste)
    t.addEventListener('focus', prime)
    const off = grid.on('select', prime)
    return () => {
      t.removeEventListener('copy', onCopy)
      t.removeEventListener('cut', onCut)
      t.removeEventListener('paste', onPaste)
      t.removeEventListener('focus', prime)
      off()
      delete grid.paste
    }
  },
}
