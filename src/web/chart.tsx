import type { TooltipComponentOption } from 'echarts/components'
import { type KeyboardEvent, useEffect, useId, useMemo, useRef } from 'react'
import { tv } from 'tailwind-variants'
import type { ChartProps, ChartType } from '../core/chart.types'
import {
  chartOption,
  type DonutSlice,
  donutSlices,
  isHorizontal,
  type PaintedSeries,
  paintSeries,
  valueAxisOf,
} from '../core/chart-option'
import { shareFormatter, valueFormatter } from '../core/format'
import { CSS_PALETTE } from '../core/tokens'
import { useStableValue } from '../core/use-stable-value'
import { prefersMotion, useEcharts } from './use-echarts'

const styles = tv({
  defaultVariants: {
    height: 'md',
  },
  slots: {
    caption: 'chart-caption sr-only',
    // The hole of a donut, laid over the plot; the pointer passes through to
    // the slices. Centred, and no wider than the hole (62% of the plot's
    // height, see DONUT_RADIUS), so a long total wraps instead of running
    // over the ring.
    centerLabel:
      'chart-center-label pointer-events-none absolute inset-0 mx-auto flex flex-col items-center justify-center text-center font-semibold text-foreground tabular-nums',
    empty:
      'chart-empty flex items-center justify-center rounded-md border border-border border-dashed text-muted-foreground text-sm',
    frame: 'chart-frame w-full',
    legend:
      'chart-legend flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground text-xs',
    legendItem: 'chart-legend-item flex items-center gap-1.5',
    loadingText: 'chart-loading-text sr-only',
    plot: 'chart-plot relative w-full',
    // `relative` keeps the visually hidden caption inside the figure; without
    // it the absolutely positioned sr-only box escaped to the nearest scroll
    // pane and gave it a phantom scroll height.
    root: 'chart relative flex w-full min-w-0 flex-col gap-3',
    skeleton: 'chart-skeleton animate-pulse rounded-md bg-muted',
    swatch: 'chart-swatch inline-block size-2.5 shrink-0 rounded-sm',
    swatchCompare:
      'chart-swatch-compare inline-block h-0 w-3 shrink-0 border-muted-foreground border-t-2 border-dashed',
    tooltip:
      'chart-tooltip flex min-w-32 flex-col gap-1 rounded-md border border-border bg-popover px-3 py-2 text-popover-foreground text-xs shadow-md',
    tooltipLabel: 'chart-tooltip-label font-medium',
    tooltipName: 'chart-tooltip-name text-muted-foreground',
    tooltipRow: 'chart-tooltip-row flex items-center gap-2',
    tooltipShare: 'chart-tooltip-share text-muted-foreground tabular-nums',
    tooltipValue: 'chart-tooltip-value ml-auto font-medium tabular-nums',
  },
  variants: {
    height: {
      lg: {
        centerLabel: 'max-w-44 text-2xl',
        empty: 'h-80',
        frame: 'h-80',
        skeleton: 'h-80',
      },
      md: {
        centerLabel: 'max-w-36 text-lg',
        empty: 'h-64',
        frame: 'h-64',
        skeleton: 'h-64',
      },
      sm: {
        centerLabel: 'max-w-22 text-sm',
        empty: 'h-40',
        frame: 'h-40',
        skeleton: 'h-40',
      },
    },
  },
})

type Slots = ReturnType<typeof styles>

// The document's language, not the browser's: a pt-BR screen on an en-US
// machine still groups 1.234. Guarded for a render without a DOM.
function documentLocale(): string | undefined {
  if (typeof document === 'undefined') {
    return undefined
  }

  return document.documentElement.lang || undefined
}

const ESCAPES: Record<string, string> = {
  '"': '&quot;',
  '&': '&amp;',
  "'": '&#39;',
  '<': '&lt;',
  '>': '&gt;',
}

// The tooltip is HTML that ECharts writes with innerHTML, and labels and
// values come from the app's data.
function escapeHtml(text: string): string {
  return text.replace(/["&'<>]/g, (character) => ESCAPES[character] ?? '')
}

function swatchHtml(entry: PaintedSeries, slots: Slots): string {
  return entry.compare
    ? `<span aria-hidden="true" class="${slots.swatchCompare()}"></span>`
    : `<span aria-hidden="true" class="${slots.swatch()}" style="background:${escapeHtml(entry.color)}"></span>`
}

function tooltipHtml(
  row: Record<string, unknown> | undefined,
  label: string,
  painted: PaintedSeries[],
  format: (value: number) => string,
  slots: Slots,
): string {
  if (!row) {
    return ''
  }

  // A series with no value at this point is left out, as Recharts' tooltip
  // left it out; a point with none at all has no tooltip.
  const rows = painted
    .filter((entry) => row[entry.key] != null)
    .map((entry) => {
      const value = row[entry.key]
      const shown = typeof value === 'number' ? format(value) : String(value)

      return `<div class="${slots.tooltipRow()}">${swatchHtml(entry, slots)}<span class="${slots.tooltipName()}">${escapeHtml(entry.label)}</span><span class="${slots.tooltipValue()}">${escapeHtml(shown)}</span></div>`
    })
    .join('')

  if (!rows) {
    return ''
  }

  return `<div class="${slots.tooltip()}" data-testid="chart-tooltip"><span class="${slots.tooltipLabel()}">${escapeHtml(label)}</span>${rows}</div>`
}

function donutTooltipHtml(
  slice: DonutSlice | undefined,
  seriesLabel: string,
  format: (value: number) => string,
  formatShare: (share: number) => string,
  slots: Slots,
): string {
  if (!slice) {
    return ''
  }

  const swatch = `<span aria-hidden="true" class="${slots.swatch()}" style="background:${escapeHtml(slice.color)}"></span>`

  return `<div class="${slots.tooltip()}" data-testid="chart-tooltip"><span class="${slots.tooltipLabel()}">${escapeHtml(slice.label)}</span><div class="${slots.tooltipRow()}">${swatch}<span class="${slots.tooltipName()}">${escapeHtml(seriesLabel)}</span><span class="${slots.tooltipValue()}">${escapeHtml(format(slice.value))}</span><span class="${slots.tooltipShare()}">${escapeHtml(formatShare(slice.share))}</span></div></div>`
}

function tooltipOption(
  type: ChartType,
  render: (dataIndex: number) => string,
): TooltipComponentOption {
  return {
    // ECharts' own box is emptied out: the `chart-tooltip` slot inside it is
    // what a theme styles.
    backgroundColor: 'transparent',
    borderWidth: 0,
    confine: true,
    extraCssText: 'box-shadow:none;',
    formatter: (params) => {
      const isParameterList = Array.isArray(params)
      const [first] = isParameterList ? params : [params]

      return first ? render(first.dataIndex) : ''
    },
    padding: 0,
    axisPointer:
      type === 'bar'
        ? {
            shadowStyle: {
              color: 'var(--muted)',
            },
            type: 'shadow',
            // ECharts paints the band over the bars (z 50), counting on its
            // own translucent grey. `--muted` is opaque and hid the bars of
            // the row under the pointer; under the bars (z 2) it is a band.
            z: 1,
          }
        : {
            lineStyle: {
              color: 'var(--border)',
              type: 'solid',
              width: 1,
            },
            type: 'line',
          },
    transitionDuration: 0,
    // A donut has no axis: the tooltip follows the slice.
    trigger: type === 'donut' ? 'item' : 'axis',
  }
}

export function Chart({
  centerLabel,
  compare,
  data,
  description,
  emptyText,
  height = 'md',
  legend,
  loading,
  loadingText,
  locale,
  orientation,
  series,
  stacked,
  title,
  type,
  valueFormat,
  xKey,
}: ChartProps) {
  const titleId = useId()
  const descriptionId = useId()
  const frame = useRef<HTMLDivElement>(null)
  const keyboard = useRef<{
    index: number | null
    showing: boolean
  }>({
    index: null,
    showing: false,
  })
  const slots = styles({
    height,
  })
  const resolvedLocale = locale ?? documentLocale()
  const format = useMemo(
    () => valueFormatter(valueFormat, resolvedLocale),
    [valueFormat, resolvedLocale],
  )
  // An inline `valueFormat` is a new function every render. The option reads
  // the latest one through this ref, so it does not rebuild the chart; the
  // effect below repaints the axis when it changes.
  const formatRef = useRef(format)
  formatRef.current = format
  const formatShare = useMemo(
    () => shareFormatter(resolvedLocale),
    [resolvedLocale],
  )
  const formatShareRef = useRef(formatShare)
  formatShareRef.current = formatShare
  const stableData = useStableValue(data)
  const stableSeries = useStableValue(series)
  const stableCompare = useStableValue(compare)
  const isDonut = type === 'donut'
  const horizontal = isHorizontal(type, orientation)
  const slices = useMemo(
    () =>
      isDonut
        ? donutSlices(stableData, xKey, stableSeries[0]?.key, CSS_PALETTE)
        : [],
    [isDonut, stableData, stableSeries, xKey],
  )
  // What the legend lists: the slices of a donut, otherwise the series and
  // the previous period last.
  const painted: PaintedSeries[] = isDonut
    ? slices.map((slice, index) => ({
        color: slice.color,
        compare: false,
        key: `${index}`,
        label: slice.label,
      }))
    : paintSeries(series, compare, CSS_PALETTE)
  // The points the keyboard walks: the slices of a donut, the rows otherwise.
  const pointCount = isDonut ? slices.length : data.length
  const isEmpty = !loading && pointCount === 0
  const plotted = !loading && !isEmpty
  // A donut has no axis to read its colours from; its legend is on unless
  // turned off.
  const showsLegend = legend ?? isDonut

  const option = useMemo(() => {
    const entries = paintSeries(stableSeries, stableCompare, CSS_PALETTE)
    const render = isDonut
      ? (dataIndex: number) =>
          donutTooltipHtml(
            slices[dataIndex],
            stableSeries[0]?.label ?? '',
            formatRef.current,
            formatShareRef.current,
            styles(),
          )
      : (dataIndex: number) =>
          tooltipHtml(
            stableData[dataIndex],
            String(stableData[dataIndex]?.[xKey] ?? ''),
            entries,
            formatRef.current,
            styles(),
          )

    return {
      ...chartOption({
        animation: prefersMotion(),
        format: (value) => formatRef.current(value),
        palette: CSS_PALETTE,
        props: {
          compare: stableCompare,
          data: stableData,
          orientation,
          series: stableSeries,
          stacked,
          type,
          xKey,
        },
      }),
      tooltip: tooltipOption(type, render),
    }
  }, [
    isDonut,
    orientation,
    slices,
    stableCompare,
    stableData,
    stableSeries,
    stacked,
    type,
    xKey,
  ])

  const chart = useEcharts(frame, option, plotted)
  const valueAxis = valueAxisOf(type, orientation)

  useEffect(() => {
    // A donut has no axis: merging one in would draw an empty grid.
    if (!valueAxis) {
      return
    }

    chart.current?.setOption({
      [valueAxis]: {
        axisLabel: {
          formatter: (value: number) => format(value),
        },
      },
    })
  }, [chart, format, valueAxis])

  // The keyboard walk Recharts' accessibility layer gave: focus shows the
  // first point, the arrows step through the points and stop at the ends,
  // Enter hides and shows the tooltip, and leaving the plot hides it but
  // keeps the place.
  const show = (dataIndex: number) => {
    keyboard.current = {
      index: dataIndex,
      showing: true,
    }

    if (isDonut) {
      // The slice lifts as under the pointer, so the eye finds it.
      chart.current?.dispatchAction({
        seriesIndex: 0,
        type: 'downplay',
      })
      chart.current?.dispatchAction({
        dataIndex,
        seriesIndex: 0,
        type: 'highlight',
      })
      chart.current?.dispatchAction({
        dataIndex,
        seriesIndex: 0,
        type: 'showTip',
      })

      return
    }

    // ECharts anchors an axis tooltip on a series; one with no value at this
    // point anchors nothing, so take the first drawn series that has one.
    const drawn = compare
      ? [compare.key, ...series.map(({ key }) => key)]
      : series.map(({ key }) => key)
    const seriesIndex = drawn.findIndex(
      (key) => typeof data[dataIndex]?.[key] === 'number',
    )

    chart.current?.dispatchAction(
      seriesIndex < 0
        ? {
            type: 'hideTip',
          }
        : {
            dataIndex,
            seriesIndex,
            type: 'showTip',
          },
    )
  }

  const hide = () => {
    keyboard.current = {
      ...keyboard.current,
      showing: false,
    }
    chart.current?.dispatchAction({
      type: 'hideTip',
    })

    if (isDonut) {
      chart.current?.dispatchAction({
        seriesIndex: 0,
        type: 'downplay',
      })
    }
  }

  const onFocus = () => {
    if (keyboard.current.index === null && pointCount > 0) {
      show(0)
    }
  }

  // A ranking reads top to bottom, so up and down walk its rows as well.
  const nextKeys = horizontal ? ['ArrowRight', 'ArrowDown'] : ['ArrowRight']
  const previousKeys = horizontal ? ['ArrowLeft', 'ArrowUp'] : ['ArrowLeft']

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const { index, showing } = keyboard.current
    const count = pointCount

    if (event.key === 'Enter') {
      if (index === null || count === 0) {
        return
      }

      event.preventDefault()

      if (showing) {
        hide()
      } else {
        show(Math.min(index, count - 1))
      }

      return
    }

    const isNext = nextKeys.includes(event.key)
    const isPrevious = previousKeys.includes(event.key)

    if (!isNext && !isPrevious) {
      return
    }

    event.preventDefault()

    if (count === 0) {
      return
    }

    // The data may have shrunk under a place kept from before.
    if (index !== null && index >= count) {
      show(count - 1)

      return
    }

    const step = isNext ? 1 : -1
    const next = index === null ? (step > 0 ? 0 : count - 1) : index + step

    if (next >= 0 && next < count) {
      show(next)
    }
  }

  const onBlur = () => {
    if (keyboard.current.showing) {
      hide()
    }
  }

  const renderBody = () => {
    if (loading) {
      return (
        <div className={slots.skeleton()} data-testid="chart-loading">
          <span className={slots.loadingText()} role="status">
            {loadingText}
          </span>
        </div>
      )
    }

    if (isEmpty) {
      return (
        <div className={slots.empty()} data-testid="chart-empty">
          {emptyText}
        </div>
      )
    }

    const plot = (
      <div
        aria-describedby={description ? descriptionId : undefined}
        aria-labelledby={titleId}
        className={slots.frame()}
        data-testid="chart-plot"
        onBlur={onBlur}
        onFocus={onFocus}
        onKeyDown={onKeyDown}
        ref={frame}
        role="application"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the plot is an application the arrow keys drive; the keyboard walk is part of the contract
        tabIndex={0}
      />
    )

    if (!isDonut || centerLabel == null) {
      return plot
    }

    return (
      <div className={slots.plot()}>
        {plot}
        <div className={slots.centerLabel()} data-testid="chart-center-label">
          {centerLabel}
        </div>
      </div>
    )
  }

  return (
    <figure
      aria-describedby={description ? descriptionId : undefined}
      aria-labelledby={titleId}
      className={slots.root()}
      data-height={height}
      data-orientation={
        type === 'bar' ? (orientation ?? 'vertical') : undefined
      }
      data-testid="chart"
      data-type={type}
    >
      <figcaption className={slots.caption()}>
        <span id={titleId}>{title}</span>
        {description ? <span id={descriptionId}>{description}</span> : null}
      </figcaption>
      {renderBody()}
      {showsLegend && plotted ? (
        <ul className={slots.legend()} data-testid="chart-legend">
          {painted.map((entry) => (
            <li className={slots.legendItem()} key={entry.key}>
              {entry.compare ? (
                <span aria-hidden className={slots.swatchCompare()} />
              ) : (
                <span
                  aria-hidden
                  className={slots.swatch()}
                  style={{
                    background: entry.color,
                  }}
                />
              )}
              {entry.label}
            </li>
          ))}
        </ul>
      ) : null}
    </figure>
  )
}
