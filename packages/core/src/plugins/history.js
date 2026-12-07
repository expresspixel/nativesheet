/**
 * Undo / redo for cell edits. Adds grid.undo() and grid.redo(),
 * bound to Ctrl/Cmd+Z and Ctrl/Cmd+Y (or Ctrl/Cmd+Shift+Z).
 * Options: { limit: 100 }
 */
export const history = {
  name: 'history',
  defaultEnabled: true,
  install(grid, { limit = 100 } = {}) {
    const undo = []
    const redo = []
    const apply = (from, to, field, source) => {
      const batch = from.pop()
      if (!batch) return false
      to.push(batch)
      const list = batch.map((ch) => [ch.row, ch.col, ch[field]])
      grid.setCells(field === 'old' ? list.reverse() : list, source)
      return true
    }
    grid.undo = () => apply(undo, redo, 'old', 'undo')
    grid.redo = () => apply(redo, undo, 'value', 'redo')
    grid.canUndo = () => undo.length > 0
    grid.canRedo = () => redo.length > 0

    const offs = [
      grid.on('change', (changes, source) => {
        if (source === 'undo' || source === 'redo') return
        undo.push(changes)
        if (undo.length > limit) undo.shift()
        redo.length = 0
      }),
      grid.on('reset', () => (undo.length = redo.length = 0)),
      grid.on('keydown', (e) => {
        if (!(e.ctrlKey || e.metaKey)) return
        const k = e.key.toLowerCase()
        if (k === 'z' && !e.shiftKey) grid.undo()
        else if (k === 'y' || (k === 'z' && e.shiftKey)) grid.redo()
        else return
        e.preventDefault()
      }),
    ]
    return () => {
      offs.forEach((off) => off())
      for (const k of ['undo', 'redo', 'canUndo', 'canRedo']) delete grid[k]
    }
  },
}
