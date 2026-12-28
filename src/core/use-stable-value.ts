import { useRef } from 'react'

/**
 * The value from the last render while it is equal by content, so an inline
 * `series={[…]}` or `data={rows.map(…)}` does not hand ECharts a new option —
 * and redraw the chart, replay its animation and close its tooltip — every
 * time the parent re-renders for something else.
 */
export function useStableValue<Value>(value: Value): Value {
  const key = JSON.stringify(value)
  const last = useRef({
    key,
    value,
  })

  if (last.current.key !== key) {
    last.current = {
      key,
      value,
    }
  }

  return last.current.value
}
