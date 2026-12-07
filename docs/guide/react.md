# React

```sh
npm install @nativesheet/react
```

```jsx
import { useRef, useState } from 'react'
import { NativeSheet } from '@nativesheet/react'

const columns = [
  { key: 'name', title: 'Name' },
  { key: 'qty', title: 'Qty', type: 'numeric' },
  { key: 'price', title: 'Price', type: 'numeric', format: { style: 'currency', currency: 'USD' } },
]

export default function Inventory() {
  const [rows] = useState(() => [
    { name: 'Desk', qty: 2, price: 300 },
    { name: 'Chair', qty: 6, price: 120 },
  ])
  const grid = useRef(null)

  return (
    <>
      <NativeSheet
        ref={grid}
        data={rows}
        columns={columns}
        height={300}
        onChange={(changes, source) => console.log(changes, source)}
      />
      <button onClick={() => grid.current.undo()}>Undo</button>
    </>
  )
}
```

- Every grid [option](/api#options) is a prop. Changing a prop updates the grid.
- `ref` is the grid instance with the full [API](/api#methods).
- `onChange(changes, source)`, `onSelect(range)` and `onReady(grid)` are the event props.
- `className` and `style` go on the wrapper `<div>`.

::: tip Keep `data` stable
The grid edits the array you pass in place. Create it once (`useState`, `useMemo`, or outside the
component). Passing a new array reloads the grid, which is what you want after fetching new data.
:::

Works with React 17, 18 and 19, including StrictMode and Next.js client components (`'use client'`).
