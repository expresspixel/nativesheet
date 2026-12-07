/**
 * Cell types. Each type may define:
 *  - parse(value, column)  convert user input before it is stored
 *  - format(value, column) text shown in the cell
 *  - editor                'text' | 'select' | 'date'
 *  - className             CSS class added to the cell
 *  - toggle                click / space toggles the value (checkbox)
 * Add your own: `types.percent = { parse: Number, format: v => v * 100 + '%' }`.
 */
const toNumber = (v) => (typeof v === 'string' && v.trim() !== '' && !isNaN(v) ? Number(v) : v === '' ? null : v)

export const types = {
  text: {},
  numeric: {
    className: 'ns-num',
    parse: toNumber,
    format(v, col) {
      if (typeof v !== 'number') return v
      if (!col.format) return +v.toPrecision(15)
      col._fmt ??= new Intl.NumberFormat(col.locale, col.format)
      return col._fmt.format(v)
    },
  },
  checkbox: {
    className: 'ns-check',
    toggle: true,
    parse: (v) => v === true || v === 'true' || v === 1 || v === '1',
    format: (v) => (v === '' || v == null ? '' : v ? '\u2611' : '\u2610'),
  },
  dropdown: { editor: 'select', className: 'ns-drop' },
  date: { editor: 'date' },
}
