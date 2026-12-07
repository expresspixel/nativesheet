import { describe, it, expect, vi } from 'vitest'
import { NativeSheet, createSheet, colName, parseTSV, toTSV } from '@nativesheet/core'
import { NativeSheet as Lite } from '@nativesheet/core/lite'

const mount = (opts) => createSheet(document.body.appendChild(document.createElement('div')), opts)

describe('core', () => {
  it('names columns like a spreadsheet', () => {
    expect([0, 25, 26, 701, 702].map(colName)).toEqual(['A', 'Z', 'AA', 'ZZ', 'AAA'])
  })

  it('renders array data with auto columns', () => {
    const g = mount({ data: [[1, 'a'], [2, 'b']] })
    expect(g.columns.map((c) => c.title)).toEqual(['A', 'B'])
    expect(g.root.querySelector('.ns-viewport')).toBeTruthy()
    expect(g.getText(1, 1)).toBe('b')
  })

  it('uses object keys as columns and edits data in place', () => {
    const data = [{ name: 'Ann', age: 30 }]
    const g = mount({ data, columns: [{ key: 'name', title: 'Name' }, { key: 'age', type: 'numeric' }] })
    const onChange = vi.fn()
    g.on('change', onChange)
    g.setCell(0, 1, '41', 'edit')
    expect(data[0].age).toBe(41)
    expect(onChange).toHaveBeenCalledWith([{ row: 0, col: 1, old: 30, value: 41 }], 'edit')
  })

  it('pads to minRows/minCols for blank spreadsheets', () => {
    const g = mount({ minRows: 50, minCols: 8 })
    expect(g.data.length).toBe(50)
    expect(g.columns.length).toBe(8)
  })

  it('respects readOnly for user edits but not API writes', () => {
    const g = mount({ data: [[1, 2]], columns: [{ readOnly: true }, {}] })
    expect(g.setCell(0, 0, 9, 'edit')).toBe(false)
    expect(g.setCell(0, 0, 9)).toBe(true)
  })

  it('sorts and filters through TanStack Table without touching data', () => {
    const data = [['b', 2], ['a', 3], ['c', 1]]
    const g = mount({ data })
    g.sort(1, 'asc')
    expect([0, 1, 2].map((r) => g.getText(g.toPhysicalRow(r), 0))).toEqual(['c', 'b', 'a'])
    g.sort(0, 'desc')
    expect(g.toPhysicalRow(0)).toBe(2)
    g.sort(0, null)
    g.filter(0, 'a')
    expect(g.rowCount()).toBe(1)
    g.filter(0, null)
    g.search('C')
    expect(g.rowCount()).toBe(1)
    expect(data[0][0]).toBe('b')
  })

  it('selects, clears and edits with the keyboard', () => {
    const g = mount({ data: [[1, 2], [3, 4]] })
    g.select(0, 0)
    g.input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    expect(g.sel.c).toBe(1)
    g.input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true }))
    expect(g.getRange()).toEqual({ r1: 0, c1: 1, r2: 1, c2: 1 })
    g.input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete' }))
    expect(g.data.map((r) => r[1])).toEqual([null, null])
    g.select(0, 0)
    g.input.dispatchEvent(new KeyboardEvent('keydown', { key: '7' }))
    expect(g.editing.el.value).toBe('7')
    g.editing.el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    expect(g.data[0][0]).toBe('7')
    expect(g.sel.r).toBe(1)
  })

  it('toggles checkboxes', () => {
    const g = mount({ data: [[false]], columns: [{ type: 'checkbox' }] })
    g.select(0, 0)
    g.input.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }))
    expect(g.data[0][0]).toBe(true)
    expect(g.getText(0, 0)).toBe('☑')
  })

  it('formats numbers with Intl options', () => {
    const g = mount({ data: [[1234.5]], columns: [{ type: 'numeric', format: { style: 'currency', currency: 'USD' }, locale: 'en-US' }] })
    expect(g.getText(0, 0)).toBe('$1,234.50')
  })

  it('runs custom plugins and hooks', () => {
    const upper = (grid) => grid.on('value', (v) => (typeof v === 'string' ? v.toUpperCase() : undefined))
    const g = mount({ data: [['hi']], plugins: [upper] })
    expect(g.getText(0, 0)).toBe('HI')
    g.on('beforeChange', () => false)
    expect(g.setCell(0, 0, 'x')).toBe(false)
  })

  it('inserts and removes rows', () => {
    const g = mount({ data: [[1], [2]] })
    g.insertRows(1, 2)
    expect(g.data.length).toBe(4)
    g.removeRows(0, 3)
    expect(g.data).toEqual([[2]])
  })

  it('lite build has no plugins', () => {
    const g = new Lite(document.body.appendChild(document.createElement('div')), { data: [['=1+1']] })
    expect(g.getText(0, 0)).toBe('=1+1')
    expect(g.undo).toBeUndefined()
  })

  it('cleans up on destroy', () => {
    const g = mount({ data: [[1]] })
    const root = g.root
    g.destroy()
    expect(root.isConnected).toBe(false)
  })
})

describe('plugins', () => {
  it('evaluates formulas and recalculates dependents', () => {
    const g = mount({ data: [[1, 2, '=A1+B1'], [3, 4, '=SUM(A1:B2)'], ['=C1*C2']] })
    expect(g.getValue(0, 2)).toBe(3)
    expect(g.getValue(1, 2)).toBe(10)
    expect(g.getValue(2, 0)).toBe(30)
    g.setCell(0, 0, 11)
    expect(g.getValue(0, 2)).toBe(13)
    expect(g.getValue(1, 2)).toBe(20)
    expect(g.getValue(2, 0)).toBe(260)
  })

  it('shows Excel errors and detects cycles', () => {
    const g = mount({ data: [['=1/0', '=C1', '=B1', '=SUM(']] })
    expect(g.getText(0, 0)).toBe('#DIV/0!')
    expect(g.getText(0, 1)).toMatch(/^#/)
    expect(g.getText(0, 3)).toBe('#ERROR!')
  })

  it('handles long dependency chains without stack overflow', () => {
    const data = Array.from({ length: 5000 }, (_, i) => [i === 0 ? 1 : `=A${i}+1`])
    const g = mount({ data })
    expect(g.getValue(4999, 0)).toBe(5000)
    g.setCell(0, 0, 10)
    expect(g.getValue(4999, 0)).toBe(5009)
  })

  it('supports custom functions and grid.evaluate', () => {
    const g = mount({ data: [[2, '=DOUBLE(A1)']], formulas: { functions: { DOUBLE: (n) => n.value * 2 } } })
    expect(g.getValue(0, 1)).toBe(4)
    expect(g.evaluate('=A1*10')).toBe(20)
  })

  it('treats numeric strings as numbers (JSON/HTML friendly)', () => {
    const g = mount({ data: [['5', '6', '=SUM(A1:B1)']] })
    expect(g.getValue(0, 2)).toBe(11)
  })

  it('undoes and redoes', () => {
    const g = mount({ data: [[1, 2]] })
    g.setCells([[0, 0, 5], [0, 1, 6]], 'edit')
    g.undo()
    expect(g.data[0]).toEqual([1, 2])
    g.redo()
    expect(g.data[0]).toEqual([5, 6])
    g.select(0, 0)
    g.input.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true }))
    expect(g.data[0]).toEqual([1, 2])
  })

  it('validates and rejects', () => {
    const g = mount({ data: [['a@b.co', 1]], columns: [{ validator: 'email' }, { type: 'numeric' }], validation: { mode: 'reject' } })
    const invalid = vi.fn()
    g.on('invalid', invalid)
    expect(g.setCell(0, 0, 'nope', 'edit')).toBe(false)
    expect(invalid).toHaveBeenCalled()
    g.setCell(0, 1, 'abc') // API writes bypass reject
    expect(g.validate()).toEqual([{ row: 0, col: 1, value: 'abc' }])
  })

  it('pastes TSV and fills a selection with one value', () => {
    const g = mount({ minRows: 3, minCols: 3 })
    g.select(0, 0)
    g.paste('1\t2\n3\t4')
    expect(g.data.slice(0, 2)).toEqual([['1', '2'], ['3', '4']])
    g.select(0, 0, 2, 2)
    g.paste('x')
    expect(g.data.flat().every((v) => v === 'x')).toBe(true)
  })

  it('round-trips TSV with quotes', () => {
    const rows = [['a\tb', 'say "hi"'], ['line\nbreak', '']]
    expect(parseTSV(toTSV(rows))).toEqual(rows)
  })
})

describe('formula nesting', () => {
  it('evaluates nested references inside functions and ranges', () => {
    const g = mount({ data: [['=2+3*4', '=A1*2+1', '=SUM(A1:B1, MAX(A1, B1)) - IF(B1>10, 1, 0)']] })
    expect(g.getValue(0, 2)).toBe(14 + 29 + 29 - 1)
  })
})

describe('formula coverage', () => {
  it('fills stubbed functions from Formula.js', () => {
    const g = mount({ data: [[3, 9, 'b', '=MAX(A1:B1)', '=MIN(A1:B1)', '=COUNTA(A1:C1)', '=UPPER(C1)', '=ROUND(PMT(0.05/12, 360, 200000), 2)', '=SUMIFS(A1:B1, A1:B1, ">4")', '=MATCH(9, A1:B1, 0)', '=VLOOKUP(3, A1:B1, 2, FALSE)']] })
    expect([3, 4, 5, 6, 7, 8, 9, 10].map((c) => g.getValue(0, c))).toEqual([9, 3, 3, 'B', -1073.64, 9, 2, 9])
  })
})
