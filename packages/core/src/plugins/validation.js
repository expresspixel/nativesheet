import { UI_SOURCES } from '../grid.js'

/** Built-in validators, usable by name: { validator: 'email' }. Add your own here. */
export const validators = {
  required: (v) => v != null && v !== '',
  numeric: (v) => typeof v === 'number' && isFinite(v),
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
}

/**
 * Is `value` valid for `column`? column.validator can be a name ('email'), a RegExp or regex string,
 * or a function (value, ctx) => boolean. Numeric columns check numbers by default,
 * and dropdowns with `strict: true` only accept their `source` values.
 */
export function isValid(column, value, ctx) {
  let rule =
    column.validator ??
    (column.type === 'numeric' ? 'numeric' : column.type === 'dropdown' && column.strict ? (v) => column.source?.includes(v) : null)
  if (!rule) return true
  if ((value == null || value === '') && rule !== 'required' && column.allowEmpty !== false) return true
  if (typeof rule === 'string') rule = validators[rule] ?? new RegExp(rule)
  return rule instanceof RegExp ? rule.test(String(value)) : !!rule(value, ctx)
}

/**
 * Cell validation. Invalid cells get the `ns-invalid` class.
 * Options: { mode: 'mark' (default) | 'reject' }. In 'reject' mode invalid edits are
 * refused and an 'invalid' event is emitted. Adds grid.validate() -> list of invalid cells.
 */
export const validation = {
  name: 'validation',
  defaultEnabled: true,
  install(grid, { mode = 'mark' } = {}) {
    grid.validate = () => {
      const bad = []
      grid.data.forEach((_, row) =>
        grid.columns.forEach((column, col) => {
          const value = grid.getValue(row, col)
          if (!isValid(column, value, { row, col, grid })) bad.push({ row, col, value })
        }),
      )
      return bad
    }
    const offs = [
      grid.on('cell', (el, ctx) => {
        if (!isValid(ctx.column, ctx.value, ctx)) el.classList.add('ns-invalid')
      }),
    ]
    if (mode === 'reject')
      offs.push(
        grid.on('beforeChange', (changes, source) => {
          if (!UI_SOURCES.has(source)) return
          const ok = changes.filter(
            (ch) =>
              (typeof ch.value === 'string' && ch.value[0] === '=') ||
              isValid(grid.columns[ch.col], ch.value, { row: ch.row, col: ch.col, grid }),
          )
          if (ok.length < changes.length) grid.emit('invalid', changes.filter((ch) => !ok.includes(ch)))
          return ok
        }),
      )
    return () => {
      offs.forEach((off) => off())
      delete grid.validate
    }
  },
}
