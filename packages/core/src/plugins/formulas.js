import FormulaParser from 'fast-formula-parser'
import * as formulajs from '@formulajs/formulajs'

const { FormulaError } = FormulaParser
const key = (r, c) => r * 16384 + c
const isFormula = (v) => typeof v === 'string' && v.length > 1 && v[0] === '='
const asNumber = (v) => (typeof v === 'string' && v.trim() !== '' && !isNaN(v) ? Number(v) : v)
const DEEP = Symbol('too deep')
const MAX_DEPTH = 100

// fast-formula-parser leaves some common functions as empty stubs (MAX, MIN, COUNTA, UPPER, PMT, ...).
// Fill those gaps from Formula.js (MIT) so ~400 Excel functions work.
const isStub = (fn) => /^\(\)\s*=>\s*\{\s*\}$/.test(String(fn))
const wrap = (fn) => (...args) => {
  const out = fn(...args.map((a) => (a?.omitted ? undefined : a?.value)))
  return out instanceof Error ? new FormulaError(out.message) : out
}
let extras
const extraFunctions = () => {
  if (extras) return extras
  const have = new FormulaParser({}).functions
  extras = {}
  for (const [name, fn] of Object.entries(formulajs))
    if (typeof fn === 'function' && /^[A-Z][A-Z0-9.]*$/.test(name) && (!have[name] || isStub(have[name]))) extras[name] = wrap(fn)
  return extras
}

/**
 * Excel-style formulas: any cell whose value starts with "=" is evaluated.
 * A1 references point at the underlying data (row 1 = data[0], column A = columns[0]),
 * so sorting and filtering never change results.
 *
 * Options:
 *  - functions: { NAME: (...args) => value }  custom functions. Each argument is { value }
 *    (see fast-formula-parser docs).
 *  - sheet: name used for references like Sheet1!A1 (default "Sheet1")
 */
export const formulas = {
  name: 'formulas',
  defaultEnabled: true,
  install(grid, { functions = {}, sheet = 'Sheet1' } = {}) {
    const cache = new Map() // cell -> computed value
    const dependents = new Map() // cell -> Set(formula cells that read it)
    const rangeDeps = new Map() // formula cell -> [{r1,c1,r2,c2}]
    const evaluating = new Set()
    let current = null

    const read = (r, c) => {
      if (current != null) {
        let set = dependents.get(key(r, c))
        if (!set) dependents.set(key(r, c), (set = new Set()))
        set.add(current)
      }
      const v = grid.getValue(r, c)
      return v instanceof FormulaError ? v : asNumber(v ?? null)
    }

    const config = {
      functions: { ...extraFunctions(), ...functions },
      onCell: ({ row, col }) => read(row - 1, col - 1),
      onRange: ({ from, to }) => {
        if (current != null) rangeDeps.get(current).push({ r1: from.row - 1, c1: from.col - 1, r2: to.row - 1, c2: to.col - 1 })
        const r2 = Math.min(to.row, grid.data.length)
        const c2 = Math.min(to.col, grid.columns.length)
        const out = []
        for (let r = from.row; r <= r2; r++) {
          const row = []
          for (let c = from.col; c <= c2; c++) row.push(grid.getValue(r - 1, c - 1) ?? null)
          out.push(row.map(asNumber))
        }
        return out.length ? out : [[null]]
      },
    }
    // One parser per nesting level, so evaluating a referenced formula never disturbs the outer parse.
    const parsers = []
    const parserAt = (depth) => (parsers[depth] ||= new FormulaParser(config))

    // Evaluate the formulas above/left of (r0, c0) first so long chains never recurse deeply.
    const warm = (r0, c0) => {
      for (let r = 0; r <= r0; r++)
        for (let c = 0; c < grid.columns.length; c++) {
          if (r === r0 && c >= c0) return
          if (isFormula(grid.getSourceValue(r, c))) grid.getValue(r, c)
        }
    }

    const compute = (r, c, src, retried) => {
      const k = key(r, c)
      if (cache.has(k)) return cache.get(k)
      if (evaluating.has(k)) return new FormulaError('#CYCLE!')
      if (evaluating.size > MAX_DEPTH) throw DEEP
      const parser = parserAt(evaluating.size)
      evaluating.add(k)
      const prev = current
      current = k
      rangeDeps.set(k, [])
      let v
      try {
        v = parser.parse(src.slice(1), { sheet, row: r + 1, col: c + 1 })
      } catch (e) {
        const deep = e === DEEP || e?.details === DEEP
        if (deep && evaluating.size > 1) throw DEEP
        if (deep) {
          evaluating.delete(k)
          current = prev
          if (retried) return new FormulaError('#DEPTH!')
          warm(r, c)
          return compute(r, c, src, true)
        }
        v = e instanceof FormulaError ? e : new FormulaError('#ERROR!', e?.message)
      } finally {
        current = prev
        evaluating.delete(k)
      }
      if (Array.isArray(v)) v = v[0]?.[0] ?? null
      cache.set(k, v ?? null)
      return v ?? null
    }

    const invalidate = (start) => {
      const stack = [start]
      const seen = new Set()
      while (stack.length) {
        const k = stack.pop()
        if (seen.has(k)) continue
        seen.add(k)
        cache.delete(k)
        dependents.get(k)?.forEach((d) => stack.push(d))
        const r = Math.floor(k / 16384)
        const c = k % 16384
        for (const [f, rects] of rangeDeps)
          if (rects.some((q) => r >= q.r1 && r <= q.r2 && c >= q.c1 && c <= q.c2)) stack.push(f)
      }
    }

    const clear = () => {
      cache.clear()
      dependents.clear()
      rangeDeps.clear()
    }

    /** Evaluate a formula that is not stored in a cell, e.g. grid.evaluate('=SUM(A1:A10)'). */
    grid.evaluate = (formula) => {
      const v = parserAt(evaluating.size).parse(String(formula).replace(/^=/, ''), { sheet, row: 1, col: 1 })
      return v instanceof FormulaError ? v.error : v
    }
    grid.recalculate = () => {
      clear()
      grid.render()
    }

    const offs = [
      grid.on('value', (v, r, c) => (isFormula(v) ? compute(r, c, v) : undefined)),
      grid.on('change', (changes) => changes.forEach((ch) => invalidate(key(ch.row, ch.col)))),
      grid.on('reset', clear),
    ]
    clear()
    return () => {
      offs.forEach((off) => off())
      delete grid.evaluate
      delete grid.recalculate
    }
  },
}

export { FormulaError }
