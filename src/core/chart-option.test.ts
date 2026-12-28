import type {
  BarSeriesOption,
  LineSeriesOption,
  PieSeriesOption,
} from 'echarts/charts'
import { describe, expect, it } from 'vitest'
import type { ChartProps } from './chart.types'
import {
  CATEGORY_LABEL_WIDTH,
  chartOption,
  DONUT_RADIUS,
  donutSlices,
  HORIZONTAL_BAR_MAX_WIDTH,
  isHorizontal,
  paintSeries,
  valueAxisOf,
} from './chart-option'
import { shareFormatter } from './format'
import { CSS_PALETTE } from './tokens'

const DAYS = [
  {
    current: 1200,
    day: 'Mon',
    previous: 900,
    refunds: 100,
  },
  {
    current: 3400,
    day: 'Tue',
    previous: 1500,
    refunds: 300,
  },
  {
    current: 2600,
    day: 'Wed',
    previous: 2100,
    refunds: 200,
  },
]

const SERIES: ChartProps['series'] = [
  {
    key: 'current',
    label: 'This week',
  },
  {
    color: 4,
    key: 'refunds',
    label: 'Refunds',
  },
]

const COMPARE = {
  key: 'previous',
  label: 'Last week',
}

function build(
  props: Partial<ChartProps> = {},
  palette = CSS_PALETTE,
  format = (value: number) => `${value}`,
) {
  const option = chartOption({
    animation: false,
    format,
    palette,
    props: {
      data: DAYS,
      series: SERIES,
      type: 'line',
      xKey: 'day',
      ...props,
    },
  })

  return {
    option,
    series: option.series as (BarSeriesOption | LineSeriesOption)[],
  }
}

describe('paintSeries', () => {
  it('paints each series with its token, 1, 2, 3… when it names none', () => {
    expect(
      paintSeries(
        [
          {
            key: 'a',
            label: 'A',
          },
          {
            key: 'b',
            label: 'B',
          },
          {
            color: 5,
            key: 'c',
            label: 'C',
          },
        ],
        undefined,
        CSS_PALETTE,
      ).map(({ color }) => color),
    ).toEqual(['var(--chart-1)', 'var(--chart-2)', 'var(--chart-5)'])
  })

  it('wraps past five series back to the first token', () => {
    const six = Array.from(
      {
        length: 6,
      },
      (_, index) => ({
        key: `k${index}`,
        label: `L${index}`,
      }),
    )

    expect(paintSeries(six, undefined, CSS_PALETTE)[5]?.color).toBe(
      'var(--chart-1)',
    )
  })

  it('puts the previous period last, in the muted colour', () => {
    const painted = paintSeries(SERIES, COMPARE, CSS_PALETTE)

    expect(painted.map(({ label }) => label)).toEqual([
      'This week',
      'Refunds',
      'Last week',
    ])
    expect(painted[2]).toMatchObject({
      color: 'var(--muted-foreground)',
      compare: true,
    })
  })

  it('takes the colours of the palette it is given', () => {
    const palette = {
      ...CSS_PALETTE,
      chart1: '#f54900',
      chart4: '#009689',
      mutedForeground: '#71717b',
    }

    expect(
      paintSeries(SERIES, COMPARE, palette).map(({ color }) => color),
    ).toEqual(['#f54900', '#009689', '#71717b'])
  })
})

describe('chartOption', () => {
  it('draws one line per series, each with its token, values in row order', () => {
    const { series } = build()

    expect(series.map((entry) => entry.type)).toEqual(['line', 'line'])
    expect(
      series.map((entry) => (entry as LineSeriesOption).lineStyle?.color),
    ).toEqual(['var(--chart-1)', 'var(--chart-4)'])
    expect(series[0]?.data).toEqual([1200, 3400, 2600])
  })

  it('puts the rows on the X axis in order', () => {
    const { option } = build()

    expect(option.xAxis).toMatchObject({
      data: ['Mon', 'Tue', 'Wed'],
      type: 'category',
    })
  })

  it('leaves a gap where a row has no number', () => {
    const { series } = build({
      data: [
        {
          current: 5,
          day: 'Mon',
        },
        {
          current: 'n/a',
          day: 'Tue',
        },
        {
          day: 'Wed',
        },
      ],
    })

    expect(series[0]?.data).toEqual([5, null, null])
  })

  it('fills an area with the token that strokes its edge', () => {
    const { series } = build({
      type: 'area',
    })

    expect(
      series.map((entry) => (entry as LineSeriesOption).areaStyle),
    ).toEqual([
      {
        color: 'var(--chart-1)',
        opacity: 0.2,
      },
      {
        color: 'var(--chart-4)',
        opacity: 0.2,
      },
    ])
  })

  it('draws no area under a line chart', () => {
    const { series } = build()

    expect(
      series.every(
        (entry) => (entry as LineSeriesOption).areaStyle === undefined,
      ),
    ).toBe(true)
  })

  it('rounds the top of every bar side by side', () => {
    const { series } = build({
      type: 'bar',
    })

    expect(series.map((entry) => entry.type)).toEqual(['bar', 'bar'])
    expect(series.map((entry) => entry.stack)).toEqual([undefined, undefined])
    expect(
      series.map((entry) => (entry as BarSeriesOption).itemStyle?.borderRadius),
    ).toEqual([
      [4, 4, 0, 0],
      [4, 4, 0, 0],
    ])
  })

  it('piles stacked bars and rounds only the top of the pile', () => {
    const { series } = build({
      stacked: true,
      type: 'bar',
    })

    expect(series.map((entry) => entry.stack)).toEqual(['stack', 'stack'])
    expect(
      series.map((entry) => (entry as BarSeriesOption).itemStyle?.borderRadius),
    ).toEqual([0, [4, 4, 0, 0]])
  })

  it('piles stacked areas', () => {
    const { series } = build({
      stacked: true,
      type: 'area',
    })

    expect(series.map((entry) => entry.stack)).toEqual(['stack', 'stack'])
  })

  it('draws lines where their values are even when stacked is set', () => {
    const { series } = build({
      stacked: true,
    })

    expect(series.map((entry) => entry.stack)).toEqual([undefined, undefined])
  })

  it('lays the previous period under a line, dashed and muted, drawn first', () => {
    const { series } = build({
      compare: COMPARE,
    })
    const [previous] = series as LineSeriesOption[]

    expect(series).toHaveLength(3)
    expect(previous?.name).toBe('Last week')
    expect(previous?.lineStyle).toEqual({
      color: 'var(--muted-foreground)',
      type: [4, 4],
      width: 2,
    })
    expect(previous?.data).toEqual([900, 1500, 2100])
  })

  it('draws the previous period as a dashed line on an area chart, with no fill', () => {
    const { series } = build({
      compare: COMPARE,
      type: 'area',
    })
    const [previous] = series as LineSeriesOption[]

    expect(previous?.type).toBe('line')
    expect(previous?.areaStyle).toBeUndefined()
    expect(previous?.lineStyle?.type).toEqual([4, 4])
  })

  it('draws the previous period as faint muted bars, never stacked', () => {
    const { series } = build({
      compare: COMPARE,
      stacked: true,
      type: 'bar',
    })
    const [previous] = series as BarSeriesOption[]

    expect(previous?.itemStyle).toMatchObject({
      color: 'var(--muted-foreground)',
      opacity: 0.35,
    })
    expect(previous?.stack).toBeUndefined()
  })

  it('draws no previous period without compare', () => {
    const { series } = build()

    expect(JSON.stringify(series)).not.toContain('muted-foreground')
  })

  it('paints grid and axis text with theme tokens, never a colour', () => {
    const { option } = build()

    expect(option.yAxis).toMatchObject({
      axisLabel: {
        color: 'var(--muted-foreground)',
      },
      splitLine: {
        lineStyle: {
          color: 'var(--border)',
        },
      },
    })
    expect(option.xAxis).toMatchObject({
      axisLabel: {
        color: 'var(--muted-foreground)',
      },
      axisLine: {
        show: false,
      },
    })
  })

  it('renders the Y axis values through the format it is given', () => {
    const { option } = build({}, CSS_PALETTE, (value) => `$${value / 100}`)
    const axis = option.yAxis as {
      axisLabel: {
        formatter: (value: number) => string
      }
    }

    expect(axis.axisLabel.formatter(2500)).toBe('$25')
  })

  it('paints a series under the pointer exactly as at rest', () => {
    // ECharts would otherwise lift the colour, which it cannot do to
    // `var(--chart-1)` — the line went blank on hover.
    for (const type of ['line', 'area'] as const) {
      for (const entry of build({
        type,
      }).series as LineSeriesOption[]) {
        expect(entry.emphasis?.lineStyle).toEqual(entry.lineStyle)
        expect(entry.emphasis?.itemStyle).toEqual(entry.itemStyle)
        expect(entry.emphasis?.areaStyle).toEqual(entry.areaStyle)
      }
    }
  })

  it('runs a line or area edge to edge, and sets bars in bands', () => {
    expect(build().option.xAxis).toMatchObject({
      boundaryGap: false,
    })
    expect(
      build({
        type: 'area',
      }).option.xAxis,
    ).toMatchObject({
      boundaryGap: false,
    })
    expect(
      build({
        type: 'bar',
      }).option.xAxis,
    ).toMatchObject({
      boundaryGap: true,
    })
  })

  it('animates only when told to', () => {
    expect(build().option.animation).toBe(false)
  })
})

const PLANS = [
  {
    plan: 'Free',
    revenue: 0,
  },
  {
    plan: 'Starter',
    revenue: 1000,
  },
  {
    plan: 'Pro',
    revenue: 2500,
  },
  {
    plan: 'Business',
    revenue: 1000,
  },
  {
    plan: 'Enterprise',
    revenue: 500,
  },
]

const REVENUE: ChartProps['series'] = [
  {
    key: 'revenue',
    label: 'Revenue',
  },
]

function donut(props: Partial<ChartProps> = {}) {
  const option = chartOption({
    animation: false,
    format: (value) => `${value}`,
    palette: CSS_PALETTE,
    props: {
      data: PLANS,
      series: REVENUE,
      type: 'donut',
      xKey: 'plan',
      ...props,
    },
  })

  return {
    option,
    pie: (option.series as PieSeriesOption[])[0],
  }
}

describe('donutSlices', () => {
  it('takes one slice per row with a positive value, named by xKey', () => {
    const slices = donutSlices(PLANS, 'plan', 'revenue', CSS_PALETTE)

    expect(slices.map(({ label, value }) => [label, value])).toEqual([
      ['Starter', 1000],
      ['Pro', 2500],
      ['Business', 1000],
      ['Enterprise', 500],
    ])
  })

  it('gives each slice its share of the whole', () => {
    expect(
      donutSlices(PLANS, 'plan', 'revenue', CSS_PALETTE).map(
        ({ share }) => share,
      ),
    ).toEqual([0.2, 0.5, 0.2, 0.1])
  })

  it('paints the slices with the five tokens in order, wrapping past five', () => {
    const seven = Array.from(
      {
        length: 7,
      },
      (_, index) => ({
        name: `c${index}`,
        value: index + 1,
      }),
    )

    expect(
      donutSlices(seven, 'name', 'value', CSS_PALETTE).map(
        ({ color }) => color,
      ),
    ).toEqual([
      'var(--chart-1)',
      'var(--chart-2)',
      'var(--chart-3)',
      'var(--chart-4)',
      'var(--chart-5)',
      'var(--chart-1)',
      'var(--chart-2)',
    ])
  })

  it('leaves out rows with no number, zero, a negative or a non-finite value', () => {
    const rows = [
      {
        name: 'a',
        value: 3,
      },
      {
        name: 'b',
        value: null,
      },
      {
        name: 'c',
        value: -2,
      },
      {
        name: 'd',
        value: Number.NaN,
      },
      {
        name: 'e',
        value: '5',
      },
      {
        name: 'f',
        value: 1,
      },
    ]

    const slices = donutSlices(rows, 'name', 'value', CSS_PALETTE)

    expect(slices.map(({ label }) => label)).toEqual(['a', 'f'])
    // Colours count only the slices drawn, so the legend reads 1, 2.
    expect(slices.map(({ color }) => color)).toEqual([
      'var(--chart-1)',
      'var(--chart-2)',
    ])
    expect(slices.map(({ share }) => share)).toEqual([0.75, 0.25])
  })

  it('has no slice without a series to measure', () => {
    expect(donutSlices(PLANS, 'plan', undefined, CSS_PALETTE)).toEqual([])
  })
})

describe('chartOption — donut', () => {
  it('draws one ring of slices with a hole, and no axis', () => {
    const { option, pie } = donut()

    expect(option.series).toHaveLength(1)
    expect(pie).toMatchObject({
      name: 'Revenue',
      radius: DONUT_RADIUS,
      type: 'pie',
    })
    expect(option.xAxis).toBeUndefined()
    expect(option.yAxis).toBeUndefined()
    expect(option.grid).toBeUndefined()
  })

  it('gives every slice its name, value and token, in row order', () => {
    expect(
      (pie().data as { name: string; value: number }[]).map(
        ({ name, value }) => [name, value],
      ),
    ).toEqual([
      ['Starter', 1000],
      ['Pro', 2500],
      ['Business', 1000],
      ['Enterprise', 500],
    ])
    expect(
      (pie().data as { itemStyle: { color: string } }[]).map(
        ({ itemStyle }) => itemStyle.color,
      ),
    ).toEqual([
      'var(--chart-1)',
      'var(--chart-2)',
      'var(--chart-3)',
      'var(--chart-4)',
    ])
  })

  it('paints a slice under the pointer exactly as at rest', () => {
    for (const slice of pie().data as {
      emphasis: { itemStyle: unknown }
      itemStyle: unknown
    }[]) {
      expect(slice.emphasis.itemStyle).toEqual(slice.itemStyle)
    }
  })

  it('separates the slices with the page colour and writes no label on them', () => {
    expect(pie()).toMatchObject({
      itemStyle: {
        borderColor: 'var(--background)',
      },
      label: {
        show: false,
      },
      labelLine: {
        show: false,
      },
    })
  })

  it('measures only the first series, and ignores compare and stacked', () => {
    const { option, pie: ring } = donut({
      compare: {
        key: 'revenue',
        label: 'Last month',
      },
      series: [
        ...REVENUE,
        {
          key: 'plan',
          label: 'Ignored',
        },
      ],
      stacked: true,
    })

    expect(option.series).toHaveLength(1)
    expect(ring?.name).toBe('Revenue')
    expect(ring).not.toHaveProperty('stack')
  })

  it('animates only when told to', () => {
    expect(donut().option.animation).toBe(false)
  })

  function pie() {
    return donut().pie as PieSeriesOption
  }
})

describe('chartOption — horizontal bars', () => {
  const RANKING = [
    {
      bookings: 120,
      name: 'Pousada Vila do Mar — Ubatuba, frente para a praia',
      previous: 90,
    },
    {
      bookings: 90,
      name: 'Hotel Centro',
      previous: 100,
    },
    {
      bookings: 40,
      name: 'Hostel Sul',
      previous: 30,
    },
  ]

  const BOOKINGS: ChartProps['series'] = [
    {
      key: 'bookings',
      label: 'Bookings',
    },
  ]

  function ranking(props: Partial<ChartProps> = {}) {
    const option = chartOption({
      animation: false,
      format: (value) => `#${value}`,
      palette: CSS_PALETTE,
      props: {
        data: RANKING,
        orientation: 'horizontal',
        series: BOOKINGS,
        type: 'bar',
        xKey: 'name',
        ...props,
      },
    })

    return {
      option,
      series: option.series as BarSeriesOption[],
      xAxis: option.xAxis as Record<string, unknown> & {
        axisLabel: { formatter: (value: number) => string }
      },
      yAxis: option.yAxis as Record<string, unknown> & {
        axisLabel: Record<string, unknown>
      },
    }
  }

  it('puts the rows down the Y axis, the first on top, and values along X', () => {
    const { xAxis, yAxis } = ranking()

    expect(yAxis).toMatchObject({
      boundaryGap: true,
      data: RANKING.map(({ name }) => name),
      inverse: true,
      type: 'category',
    })
    expect(xAxis.type).toBe('value')
    expect(xAxis.axisLabel.formatter(1200)).toBe('#1200')
  })

  it('cuts long row labels with an ellipsis at a fixed width, naming every row', () => {
    expect(ranking().yAxis.axisLabel).toMatchObject({
      ellipsis: '…',
      interval: 0,
      overflow: 'truncate',
      width: CATEGORY_LABEL_WIDTH,
    })
  })

  it('rounds the end of every bar and caps its thickness', () => {
    for (const bar of ranking().series) {
      expect(bar.itemStyle?.borderRadius).toEqual([0, 4, 4, 0])
      expect(bar.barMaxWidth).toBe(HORIZONTAL_BAR_MAX_WIDTH)
    }
  })

  it('piles stacked bars and rounds only the end of the pile', () => {
    const { series } = ranking({
      series: [
        ...BOOKINGS,
        {
          key: 'previous',
          label: 'Cancelled',
        },
      ],
      stacked: true,
    })

    expect(series.map(({ stack }) => stack)).toEqual(['stack', 'stack'])
    expect(series.map(({ itemStyle }) => itemStyle?.borderRadius)).toEqual([
      0,
      [0, 4, 4, 0],
    ])
  })

  it('draws the previous period as faint lying bars, never stacked', () => {
    const [previous] = ranking({
      compare: {
        key: 'previous',
        label: 'Last month',
      },
      stacked: true,
    }).series

    expect(previous).toMatchObject({
      barMaxWidth: HORIZONTAL_BAR_MAX_WIDTH,
      itemStyle: {
        borderRadius: [0, 4, 4, 0],
        color: 'var(--muted-foreground)',
        opacity: 0.35,
      },
      name: 'Last month',
    })
    expect(previous?.stack).toBeUndefined()
  })

  it('keeps standing bars as they were when orientation is vertical or unset', () => {
    for (const orientation of ['vertical', undefined] as const) {
      const option = chartOption({
        animation: false,
        format: (value) => `${value}`,
        palette: CSS_PALETTE,
        props: {
          data: RANKING,
          orientation,
          series: BOOKINGS,
          type: 'bar',
          xKey: 'name',
        },
      })
      const [bar] = option.series as BarSeriesOption[]

      expect(option.xAxis).toMatchObject({
        type: 'category',
      })
      expect(option.yAxis).toMatchObject({
        type: 'value',
      })
      expect(bar?.itemStyle?.borderRadius).toEqual([4, 4, 0, 0])
      expect(bar?.barMaxWidth).toBeUndefined()
    }
  })

  it('lays only bars down: a line chart ignores orientation', () => {
    const option = chartOption({
      animation: false,
      format: (value) => `${value}`,
      palette: CSS_PALETTE,
      props: {
        data: RANKING,
        orientation: 'horizontal',
        series: BOOKINGS,
        type: 'line',
        xKey: 'name',
      },
    })

    expect(option.xAxis).toMatchObject({
      type: 'category',
    })
  })
})

describe('isHorizontal and valueAxisOf', () => {
  it('lays down only a bar chart asked to', () => {
    expect(isHorizontal('bar', 'horizontal')).toBe(true)
    expect(isHorizontal('bar', 'vertical')).toBe(false)
    expect(isHorizontal('bar', undefined)).toBe(false)
    expect(isHorizontal('area', 'horizontal')).toBe(false)
    expect(isHorizontal('donut', 'horizontal')).toBe(false)
  })

  it('names the axis valueFormat renders, none on a donut', () => {
    expect(valueAxisOf('line', undefined)).toBe('yAxis')
    expect(valueAxisOf('bar', 'vertical')).toBe('yAxis')
    expect(valueAxisOf('bar', 'horizontal')).toBe('xAxis')
    expect(valueAxisOf('donut', undefined)).toBeNull()
  })
})

describe('shareFormatter', () => {
  it('writes a share as a percentage in the locale, to one decimal', () => {
    expect(shareFormatter('en-US')(0.5)).toBe('50%')
    expect(shareFormatter('en-US')(0.125)).toBe('12.5%')
    expect(shareFormatter('pt-BR')(0.125)).toBe('12,5%')
  })
})
