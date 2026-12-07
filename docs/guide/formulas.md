# Formulas

Any value that starts with `=` is a formula. Formulas are on by default; turn them off with `formulas: false`.

```json
{
  "data": [
    [10, 20, "=A1+B1"],
    [30, 40, "=SUM(A1:B2)"],
    ["=AVERAGE(A1:A2)", "=IF(C2>50, \"big\", \"small\")", "=VLOOKUP(30, A1:B2, 2, FALSE)"]
  ]
}
```

<Demo />

- References use the usual A1 style: `A1`, `$B$2`, `A1:C10`, `A:A`.
- Editing a cell recalculates everything that depends on it, and nothing else.
- Errors show like Excel: `#DIV/0!`, `#VALUE!`, `#REF!`, `#NAME?`, and `#CYCLE!` for circular references.
- Numbers typed as text (`"5"` in JSON) count as numbers in formulas.
- `A1` is always the first row and column of your **data**, even when the grid is sorted or filtered.

## Functions

About 400 Excel functions, including:

- **Math**: SUM, SUMIF, SUMIFS, SUMPRODUCT, ROUND, ABS, MOD, POWER, SQRT, PRODUCT
- **Statistics**: AVERAGE, AVERAGEIF, COUNT, COUNTA, COUNTIF, COUNTIFS, MAX, MIN, MEDIAN, STDEV.S
- **Logic**: IF, IFS, IFERROR, AND, OR, NOT, XOR, SWITCH
- **Lookup**: VLOOKUP, HLOOKUP, INDEX, MATCH, LOOKUP, CHOOSE
- **Text**: CONCAT, LEFT, RIGHT, MID, LEN, UPPER, LOWER, TRIM, SUBSTITUTE, TEXT
- **Date**: TODAY, NOW, DATE, YEAR, MONTH, DAY, EDATE, NETWORKDAYS, DATEDIF
- **Finance**: PMT, FV, PV, NPV, IRR, RATE

The engine is [fast-formula-parser](https://github.com/LesterLyu/fast-formula-parser), with gaps filled by
[Formula.js](https://formulajs.info). Both are MIT.

## Custom functions

```js
createSheet('#grid', {
  data: [[100, '=TAX(A1)']],
  formulas: {
    functions: {
      TAX: (amount) => amount.value * 0.2, // each argument arrives as { value }
    },
  },
})
```

## From code

```js
grid.getSourceValue(0, 2) // "=A1+B1"
grid.getValue(0, 2)       // 30
grid.evaluate('=SUM(A1:A10) * 2')
grid.recalculate()        // clear caches, e.g. after changing custom functions
```

## Limits

- One sheet per grid (no `Sheet2!A1` across grids yet).
- Inserting or removing rows doesn't rewrite references in existing formulas.
