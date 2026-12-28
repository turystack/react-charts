import { useMemo, useRef } from 'react'
import { tv } from 'tailwind-variants'
import type { SparklineProps } from '../core/sparkline.types'
import { sparklineOption } from '../core/sparkline-option'
import { useStableValue } from '../core/use-stable-value'
import { useEcharts } from './use-echarts'

const styles = tv({
  defaultVariants: {
    height: 'xs',
    trend: 'neutral',
  },
  slots: {
    root: 'sparkline w-full min-w-12',
  },
  variants: {
    height: {
      sm: {
        root: 'h-10',
      },
      xs: {
        root: 'h-6',
      },
    },
    // The same success and destructive tokens a signed number takes in
    // react-ui (FormatterText's tone), so the line and the figure beside it
    // agree. The values are react-ui's; this package only maps the names.
    trend: {
      down: {
        root: 'sparkline-down text-destructive',
      },
      neutral: {
        root: 'sparkline-neutral text-muted-foreground',
      },
      up: {
        root: 'sparkline-up text-success',
      },
    },
  },
})

export function Sparkline({
  data,
  height = 'xs',
  label,
  trend = 'neutral',
  variant = 'line',
}: SparklineProps) {
  const host = useRef<HTMLDivElement>(null)
  const { root } = styles({
    height,
    trend,
  })
  const stableData = useStableValue(data)
  const option = useMemo(
    () =>
      sparklineOption({
        // The marks take the colour of the text, which `trend` sets.
        color: 'currentColor',
        data: stableData,
        variant,
      }),
    [stableData, variant],
  )

  useEcharts(host, option, data.length > 0)

  // One image with a name, or nothing at all to assistive tech — never a
  // bare group of unnamed shapes.
  const semantics = label
    ? {
        'aria-label': label,
        role: 'img' as const,
      }
    : {
        'aria-hidden': true,
      }

  return (
    <div
      className={root()}
      data-height={height}
      data-testid="sparkline"
      data-trend={trend}
      ref={host}
      {...semantics}
    />
  )
}
