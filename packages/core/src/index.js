import { NativeSheet as Base } from './grid.js'
import { formulas } from './plugins/formulas.js'
import { history } from './plugins/history.js'
import { clipboard } from './plugins/clipboard.js'
import { validation } from './plugins/validation.js'
import { save } from './plugins/save.js'

/** The full grid: formulas, undo/redo, clipboard, validation and saving built in.
 * Switch them with options: { formulas: false, history: { limit: 50 } } */
export class NativeSheet extends Base {
  static plugins = { formulas, history, clipboard, validation, save }
}

/** Create a grid: createSheet('#el', { data, columns, ...options }). */
export const createSheet = (el, options) => new NativeSheet(el, options)

export { colName, UI_SOURCES, types, css, injectStyles } from './lite.js'
export { formulas, FormulaError } from './plugins/formulas.js'
export { history } from './plugins/history.js'
export { clipboard, toTSV, parseTSV } from './plugins/clipboard.js'
export { validation, validators, isValid } from './plugins/validation.js'
export { save } from './plugins/save.js'
