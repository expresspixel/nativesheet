# @nativesheet/react

React component for [NativeSheet](https://github.com/expresspixel/nativesheet), a spreadsheet datagrid with Excel formulas.

![NativeSheet](https://raw.githubusercontent.com/expresspixel/nativesheet/main/docs/public/screenshot.png)

```sh
npm install @nativesheet/react
```

```jsx
import { useRef, useState } from 'react'
import { NativeSheet } from '@nativesheet/react'

export default function Budget() {
  const [rows] = useState([['Rent', 1200], ['Food', 450], ['Total', '=SUM(B1:B2)']])
  const grid = useRef(null)
  return (
    <>
      <NativeSheet ref={grid} data={rows} height={300} saveUrl="/api/sheet" onChange={(changes) => console.log(changes)} />
      <button onClick={() => grid.current.undo()}>Undo</button>
    </>
  )
}
```

- Every grid option is a prop. `ref` is the grid instance.
- Events: `onChange`, `onSelect`, `onReady`, `onSaved`, `onSaveError`. Save your own way with `onSave`.
- Keep `data` stable (`useState`/`useMemo`): the grid edits it in place, and a new array reloads the grid.
- React 17, 18 and 19. In Next.js, use it in a client component.

Full docs: [github.com/expresspixel/nativesheet](https://github.com/expresspixel/nativesheet). MIT licensed.
