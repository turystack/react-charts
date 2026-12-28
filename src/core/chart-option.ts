import type {
  BarSeriesOption,
  LineSeriesOption,
  PieSeriesOption,
} from 'echarts/charts'
import type { GridComponentOption } from 'echarts/components'
import type { ComposeOption } from 'echarts/core'

import type {
  ChartColor,
  ChartOrientation,
  ChartProps,
  ChartType,
} from './chart.types'
import type { ChartPalette } from './tokens'

export type ChartOption = ComposeOption<
  BarSeriesOption | GridComponentOption | LineSeriesOption | PieSeriesOption
>

/** One entry of the legend and the tooltip: a series, or the previous period. */
export type PaintedSeries = {
  color: string
  compare: boolean
  key: string
  label: string
}

const TOKEN_KEYS = {
  1: 'chart1',
  2: 'chart2',
  3: 'chart3',
  4: 'chart4',
  5: 'chart5',
} as const satisfies Record<ChartColor, keyof ChartPalette>

/**
 * Series in the order given, coloured by token index — 1, 2, 3… for those
 * that name none — and the previous period last, the order a reader expects
 * in the legend and tooltip although it is drawn first.
 */
export function paintSeries(
  series: ChartProps['series'],
  compare: ChartProps['compare'],
  palette: ChartPalette,
): PaintedSeries[] {
  const painted = series.map((entry, index) => ({
    color: palette[TOKEN_KEYS[entry.color ?? tokenAt(index)]],
    compare: false,
    key: entry.key,
    label: entry.label,
  }))

  return compare
    ? [
        ...painted,
        {
          color: palette.mutedForeground,
          compare: true,
          key: compare.key,
          label: compare.label,
        },
      ]
    : painted
}

/** One slice of a donut, in the order of the rows it comes from. */
export type DonutSlice = {
  color: string
  label: string
  share: number // the slice's part of the whole, 0…1
  value: number
}

function tokenAt(index: number): ChartColor {
  return ((index % 5) + 1) as ChartColor
}

/**
 * The slices a donut draws: one per row with a positive value under
 * `valueKey`, named by `xKey`, coloured 1, 2, 3… in that order. A row with no
 * value, zero or a negative one has no share of the whole and is left out —
 * of the plot, the legend and the colour count alike.
 */
export function donutSlices(
  data: ChartProps['data'],
  xKey: string,
  valueKey: string | undefined,
  palette: ChartPalette,
): DonutSlice[] {
  if (valueKey === undefined) {
    return []
  }

  const kept = data.flatMap((row) => {
    const value = row[valueKey]
    const isSlice =
      typeof value === 'number' && Number.isFinite(value) && value > 0

    return isSlice
      ? [
          {
            label: String(row[xKey] ?? ''),
            value,
          },
        ]
      : []
  })
  const total = kept.reduce((sum, slice) => sum + slice.value, 0)

  return kept.map((slice, index) => ({
    ...slice,
    color: palette[TOKEN_KEYS[tokenAt(index)]],
    share: slice.value / total,
  }))
}

/**
 * The axis that carries the values — the one `valueFormat` renders: Y when
 * the bars stand, X when they lie down, none on a donut.
 */
export function valueAxisOf(
  type: ChartType,
  orientation: ChartOrientation | undefined,
): 'xAxis' | 'yAxis' | null {
  if (type === 'donut') {
    return null
  }

  return isHorizontal(type, orientation) ? 'xAxis' : 'yAxis'
}

/** Whether the rows run down the Y axis: a bar chart laid on its side. */
export function isHorizontal(
  type: ChartType,
  orientation: ChartOrientation | undefined,
): boolean {
  return type === 'bar' && orientation === 'horizontal'
}

function column(data: ChartProps['data'], key: string): (number | null)[] {
  return data.map((row) => {
    const value = row[key]

    if (typeof value !== 'number') {
      return null
    }

    const isFiniteNumber = Number.isFinite(value)

    return isFiniteNumber ? value : null
  })
}

/**
 * How much a line bends between points. Recharts drew a monotone cubic,
 * which ECharts does not have: its `smoothMonotone` flattens every point
 * into a step, and full smoothing overshoots the peaks. 0.3 was the closest
 * of the three side by side.
 */
export const SMOOTH = 0.3

type Corners = [number, number, number, number]

// ECharts lists the corners clockwise from the top left. A standing bar is
// rounded at its top, a lying one at its right end.
const ROUNDED_TOP: Corners = [4, 4, 0, 0]
const ROUNDED_END: Corners = [0, 4, 4, 0]

/**
 * The widest a lying bar gets. A ranking of three rows in a 256px plot would
 * otherwise draw slabs 60px thick.
 */
export const HORIZONTAL_BAR_MAX_WIDTH = 28

/**
 * How wide a ranking's row labels may run before they are cut with "…". The
 * tooltip carries the whole name.
 */
export const CATEGORY_LABEL_WIDTH = 128

function drawSeries(
  type: ChartType,
  entry: PaintedSeries,
  values: (number | null)[],
  stacked: boolean,
  topOfStack: boolean,
  horizontal: boolean,
  palette: ChartPalette,
): BarSeriesOption | LineSeriesOption {
  if (type === 'bar') {
    return {
      barMaxWidth: horizontal ? HORIZONTAL_BAR_MAX_WIDTH : undefined,
      // Only the end of a pile is rounded: a rounded joint between two
      // series would read as two bars.
      itemStyle: {
        borderRadius:
          stacked && !topOfStack ? 0 : horizontal ? ROUNDED_END : ROUNDED_TOP,
        color: entry.color,
      },
      emphasis: {
        disabled: true,
      },
      name: entry.label,
      stack: stacked ? 'stack' : undefined,
      type: 'bar',
      data: values,
    }
  }

  const areaStyle =
    type === 'area'
      ? {
          color: entry.color,
          opacity: 0.2,
        }
      : undefined
  // The point under the pointer: the series colour ringed with the page
  // behind it. Hidden until then.
  const itemStyle = {
    borderColor: palette.background,
    borderWidth: 2,
    color: entry.color,
  }
  const lineStyle = {
    color: entry.color,
    width: 2,
  }

  return {
    areaStyle,
    // Under the pointer ECharts lifts the series colour unless told what to
    // paint. It cannot lift `var(--chart-1)`, and the line came out
    // unpainted; the same styles, given explicitly, keep it as it is.
    emphasis: {
      areaStyle,
      itemStyle,
      lineStyle,
    },
    itemStyle,
    lineStyle,
    name: entry.label,
    showSymbol: false,
    smooth: SMOOTH,
    stack: stacked && type === 'area' ? 'stack' : undefined,
    symbol: 'circle',
    symbolSize: 8,
    type: 'line',
    data: values,
  }
}

function drawCompare(
  type: ChartType,
  entry: PaintedSeries,
  values: (number | null)[],
  horizontal: boolean,
): BarSeriesOption | LineSeriesOption {
  if (type === 'bar') {
    return {
      barMaxWidth: horizontal ? HORIZONTAL_BAR_MAX_WIDTH : undefined,
      emphasis: {
        disabled: true,
      },
      itemStyle: {
        borderRadius: horizontal ? ROUNDED_END : ROUNDED_TOP,
        color: entry.color,
        opacity: 0.35,
      },
      name: entry.label,
      type: 'bar',
      data: values,
    }
  }

  return {
    emphasis: {
      disabled: true,
    },
    lineStyle: {
      color: entry.color,
      type: [4, 4],
      width: 2,
    },
    name: entry.label,
    smooth: SMOOTH,
    symbol: 'none',
    type: 'line',
    data: values,
  }
}

export type ChartOptionInput = {
  animation: boolean
  format: (value: number) => string
  palette: ChartPalette
  props: Pick<
    ChartProps,
    'compare' | 'data' | 'orientation' | 'series' | 'stacked' | 'type' | 'xKey'
  >
}

/**
 * How far the hole and the ring reach, as a share of half the plot's shorter
 * side. The hole is wide enough for a total in the centre.
 */
export const DONUT_RADIUS: [string, string] = ['62%', '88%']

function donutOption({
  animation,
  palette,
  props,
}: Omit<ChartOptionInput, 'format'>): ChartOption {
  const { data, series, xKey } = props
  const [measured] = series
  const slices = donutSlices(data, xKey, measured?.key, palette)

  return {
    animation,
    series: [
      {
        avoidLabelOverlap: false,
        center: ['50%', '50%'],
        data: slices.map((slice) => {
          // Under the pointer ECharts lifts the slice colour unless told
          // what to paint, and it cannot lift `var(--chart-1)`: the same
          // colour, given explicitly, keeps the slice painted.
          const itemStyle = {
            color: slice.color,
          }

          return {
            emphasis: {
              itemStyle,
            },
            itemStyle,
            name: slice.label,
            value: slice.value,
          }
        }),
        emphasis: {
          scale: true,
          scaleSize: 4,
        },
        // The page behind the ring separates the slices.
        itemStyle: {
          borderColor: palette.background,
          borderWidth: 2,
        },
        label: {
          show: false,
        },
        labelLine: {
          show: false,
        },
        name: measured?.label,
        radius: DONUT_RADIUS,
        showEmptyCircle: false,
        type: 'pie',
      },
    ],
  }
}

/**
 * Everything a chart draws, as one ECharts option. The tooltip is not here:
 * the component adds it.
 */
export function chartOption({
  animation,
  format,
  palette,
  props,
}: ChartOptionInput): ChartOption {
  if (props.type === 'donut') {
    return donutOption({
      animation,
      palette,
      props,
    })
  }

  const { compare, data, orientation, series, stacked, type, xKey } = props
  const painted = paintSeries(series, undefined, palette)
  const isStacked = Boolean(stacked)
  const stack = isStacked && type !== 'line'
  const horizontal = isHorizontal(type, orientation)
  const axisLabel = {
    color: palette.mutedForeground,
    fontSize: 12,
  }

  const drawn: (BarSeriesOption | LineSeriesOption)[] = painted.map(
    (entry, index) =>
      drawSeries(
        type,
        entry,
        column(data, entry.key),
        stack,
        index === painted.length - 1,
        horizontal,
        palette,
      ),
  )

  const categories = data.map((row) => String(row[xKey] ?? ''))
  const categoryAxis = horizontal
    ? {
        axisLabel: {
          ...axisLabel,
          ellipsis: '…',
          // A ranking names every row; cutting the long names keeps them all.
          interval: 0,
          margin: 8,
          overflow: 'truncate' as const,
          width: CATEGORY_LABEL_WIDTH,
        },
        axisLine: {
          show: false,
        },
        axisTick: {
          show: false,
        },
        boundaryGap: true,
        data: categories,
        // The first row on top, the way a ranking reads.
        inverse: true,
        type: 'category' as const,
      }
    : {
        axisLabel: {
          ...axisLabel,
          hideOverlap: true,
          margin: 8,
        },
        // Recharts put a line or area chart on a point scale — the first and
        // last points on the plot's edges — and bars in bands.
        boundaryGap: type === 'bar',
        axisLine: {
          show: false,
        },
        axisTick: {
          show: false,
        },
        data: categories,
        type: 'category' as const,
      }
  const valueAxis = {
    axisLabel: {
      ...axisLabel,
      formatter: (value: number) => format(value),
      // Lying down, the values run along the bottom and may collide.
      hideOverlap: horizontal ? true : undefined,
      margin: horizontal ? 8 : 4,
    },
    axisLine: {
      show: false,
    },
    axisTick: {
      show: false,
    },
    splitLine: {
      lineStyle: {
        color: palette.border,
      },
    },
    type: 'value' as const,
  }

  // The previous period goes first so it is painted underneath, and is
  // never stacked.
  if (compare) {
    const [previous] = paintSeries([], compare, palette)

    if (previous) {
      drawn.unshift(
        drawCompare(type, previous, column(data, compare.key), horizontal),
      )
    }
  }

  return {
    animation,
    grid: {
      bottom: 0,
      left: 8,
      // The last label is centred on the last point, so half of it hangs
      // past the plot; the bounds keep every label inside the frame.
      outerBoundsContain: 'axisLabel',
      outerBoundsMode: 'same',
      right: 28,
      top: 8,
    },
    series: drawn,
    xAxis: horizontal ? valueAxis : categoryAxis,
    yAxis: horizontal ? categoryAxis : valueAxis,
  }
}
