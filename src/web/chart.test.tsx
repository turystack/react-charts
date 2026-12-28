import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import type { ChartProps } from '../core/chart.types'
import { CHART_SLOTS, slotClass } from '../core/slots'
import { Chart } from './chart'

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

function renderChart(props: Partial<ChartProps> = {}) {
  return render(
    <Chart
      data={DAYS}
      emptyText="No payments this week"
      loadingText="Loading gross volume"
      series={SERIES}
      title="Gross volume"
      type="line"
      xKey="day"
      {...props}
    />,
  )
}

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

function renderDonut(props: Partial<ChartProps> = {}) {
  return render(
    <Chart
      data={PLANS}
      emptyText="No revenue yet"
      loadingText="Loading revenue by plan"
      series={[
        {
          key: 'revenue',
          label: 'Revenue',
        },
      ]}
      title="Revenue by plan"
      type="donut"
      xKey="plan"
      {...props}
    />,
  )
}

const LONG_NAME = 'Pousada Vila do Mar — Ubatuba, frente para a praia'

const RANKING = [
  {
    bookings: 120,
    name: LONG_NAME,
  },
  {
    bookings: 90,
    name: 'Hotel Centro',
  },
  {
    bookings: 40,
    name: 'Hostel Sul',
  },
]

function renderRanking(props: Partial<ChartProps> = {}) {
  return render(
    <Chart
      data={RANKING}
      emptyText="No bookings yet"
      loadingText="Loading the ranking"
      orientation="horizontal"
      series={[
        {
          key: 'bookings',
          label: 'Bookings',
        },
      ]}
      title="Top properties"
      type="bar"
      xKey="name"
      {...props}
    />,
  )
}

/** The plot's SVG marks with a paint, by the attribute that carries it. */
function painted(container: HTMLElement, attribute: 'fill' | 'stroke') {
  return Array.from(
    container.querySelectorAll<SVGPathElement>(
      `[data-testid="chart-plot"] svg path[${attribute}^="var("]`,
    ),
  )
}

function strokes(container: HTMLElement) {
  return (
    painted(container, 'stroke')
      .map((path) => path.getAttribute('stroke'))
      // Grid lines, and the ring around the point under the pointer.
      .filter(
        (stroke) =>
          stroke !== 'var(--border)' && stroke !== 'var(--background)',
      )
  )
}

function axisText(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll('[data-testid="chart-plot"] svg text'),
  ).map((text) => text.textContent ?? '')
}

function yTicksOf(container: HTMLElement) {
  return axisText(container).filter((text) => !/^[A-Z][a-z]{2}$/.test(text))
}

describe('Chart (web)', () => {
  it('draws one line per series, each painted with its chart token', () => {
    const { container } = renderChart()

    expect(strokes(container)).toEqual(['var(--chart-1)', 'var(--chart-4)'])
  })

  it('fills an area chart with the token that strokes its edge', () => {
    const { container } = renderChart({
      type: 'area',
    })

    const fills = painted(container, 'fill')

    expect(fills.map((fill) => fill.getAttribute('fill'))).toEqual([
      'var(--chart-1)',
      'var(--chart-4)',
    ])
    expect(
      fills.every((fill) => fill.getAttribute('fill-opacity') === '0.2'),
    ).toBe(true)
    expect(strokes(container)).toEqual(['var(--chart-1)', 'var(--chart-4)'])
  })

  it('draws one bar per row per series, and no line', () => {
    const { container } = renderChart({
      type: 'bar',
    })

    const fills = painted(container, 'fill').map((bar) =>
      bar.getAttribute('fill'),
    )

    expect(fills.filter((fill) => fill === 'var(--chart-1)')).toHaveLength(3)
    expect(fills.filter((fill) => fill === 'var(--chart-4)')).toHaveLength(3)
    expect(strokes(container)).toEqual([])
  })

  it('rounds only the top of a stacked pile', () => {
    const { container } = renderChart({
      stacked: true,
      type: 'bar',
    })

    const shape = (fill: string) =>
      painted(container, 'fill')
        .filter((bar) => bar.getAttribute('fill') === fill)
        .map((bar) => bar.getAttribute('d') ?? '')

    expect(shape('var(--chart-1)').some((d) => d.includes('A'))).toBe(false)
    expect(shape('var(--chart-4)').every((d) => d.includes('A'))).toBe(true)
  })

  it('lays the previous period under the series as a dashed muted line', () => {
    const { container } = renderChart({
      compare: COMPARE,
    })

    const [previous] = painted(container, 'stroke').filter(
      (path) => path.getAttribute('stroke') === 'var(--muted-foreground)',
    )

    expect(previous).toHaveAttribute('stroke-dasharray', '4,4')
    // Drawn first, so it sits underneath.
    expect(strokes(container)).toEqual([
      'var(--muted-foreground)',
      'var(--chart-1)',
      'var(--chart-4)',
    ])
  })

  it('draws the previous period as faint muted bars on a bar chart', () => {
    const { container } = renderChart({
      compare: COMPARE,
      type: 'bar',
    })

    const previous = painted(container, 'fill').filter(
      (bar) => bar.getAttribute('fill') === 'var(--muted-foreground)',
    )

    expect(previous).toHaveLength(3)
    expect(previous[0]).toHaveAttribute('fill-opacity', '0.35')
  })

  it('paints grid and axis text with theme tokens, never a colour', () => {
    const { container } = renderChart()

    const grid = painted(container, 'stroke').filter(
      (path) => path.getAttribute('stroke') === 'var(--border)',
    )
    const text = container.querySelectorAll(
      '[data-testid="chart-plot"] svg text',
    )

    expect(grid.length).toBeGreaterThan(0)
    expect(text.length).toBeGreaterThan(0)
    for (const label of text) {
      expect(label).toHaveAttribute('fill', 'var(--muted-foreground)')
    }
  })

  it('renders Y axis values through valueFormat', () => {
    const { container } = renderChart({
      valueFormat: (value) => `$${value / 100}`,
    })

    const yTicks = yTicksOf(container)

    expect(yTicks.length).toBeGreaterThan(0)
    expect(yTicks.every((tick) => tick.startsWith('$'))).toBe(true)
  })

  it('groups thousands on the Y axis for the given locale', () => {
    const { container } = renderChart({
      locale: 'en-US',
    })
    const big = yTicksOf(container).filter((tick) => tick.length > 3)

    expect(big.length).toBeGreaterThan(0)
    expect(big.every((tick) => /^\d{1,3}(,\d{3})+$/.test(tick))).toBe(true)
  })

  it('takes the locale from <html lang> when none is given', () => {
    document.documentElement.lang = 'pt-BR'

    try {
      const { container } = renderChart()
      const big = yTicksOf(container).filter((tick) => tick.length > 3)

      expect(big.length).toBeGreaterThan(0)
      expect(big.every((tick) => /^\d{1,3}(\.\d{3})+$/.test(tick))).toBe(true)
    } finally {
      document.documentElement.lang = ''
    }
  })

  it('walks the tooltip through the points from the keyboard', async () => {
    const user = userEvent.setup()

    renderChart({
      compare: COMPARE,
      valueFormat: (value) => `$${value}`,
    })

    await user.tab()

    expect(screen.getByTestId('chart-plot')).toHaveFocus()

    await user.keyboard('{ArrowRight}')

    const tooltip = await screen.findByTestId('chart-tooltip')

    // Series in the order given, the previous period last — the legend's
    // order, although the previous period is drawn first.
    expect(tooltip.textContent).toBe(
      'TueThis week$3400Refunds$300Last week$1500',
    )
    expect(tooltip.className).toContain('bg-popover')

    await user.keyboard('{ArrowRight}{ArrowRight}')

    await waitFor(() =>
      expect(screen.getByTestId('chart-tooltip').textContent).toMatch(/^Wed/),
    )

    await user.keyboard('{ArrowLeft}')

    await waitFor(() =>
      expect(screen.getByTestId('chart-tooltip').textContent).toMatch(/^Tue/),
    )
  })

  it.each(['line', 'area'] as const)(
    'keeps every %s drawn while the tooltip is up',
    async (type) => {
      const user = userEvent.setup()
      const { container } = renderChart({
        compare: COMPARE,
        type,
      })

      await user.tab()
      await user.keyboard('{ArrowRight}')
      await screen.findByTestId('chart-tooltip')

      // ECharts lifts the colour of the series under the pointer; a lift it
      // cannot compute from `var(--chart-1)` used to leave the line unpainted.
      expect(strokes(container)).toEqual([
        'var(--muted-foreground)',
        'var(--chart-1)',
        'var(--chart-4)',
      ])
    },
  )

  it('shows the first point as soon as the plot takes focus', async () => {
    const user = userEvent.setup()

    renderChart()

    await user.tab()

    expect((await screen.findByTestId('chart-tooltip')).textContent).toMatch(
      /^Mon/,
    )
  })

  it('hides and shows the tooltip with Enter, in place', async () => {
    const user = userEvent.setup()

    renderChart()

    await user.tab()
    await user.keyboard('{ArrowRight}')
    await screen.findByTestId('chart-tooltip')
    await user.keyboard('{Enter}')

    await waitFor(() =>
      expect(screen.queryByTestId('chart-tooltip')).not.toBeVisible(),
    )

    await user.keyboard('{Enter}')

    await waitFor(() =>
      expect(screen.getByTestId('chart-tooltip')).toBeVisible(),
    )
    expect(screen.getByTestId('chart-tooltip').textContent).toMatch(/^Tue/)
  })

  it('hides on leaving the plot and picks up where it was on return', async () => {
    const user = userEvent.setup()

    renderChart()

    await user.tab()
    await user.keyboard('{ArrowRight}')
    await screen.findByTestId('chart-tooltip')
    await user.tab()

    await waitFor(() =>
      expect(screen.queryByTestId('chart-tooltip')).not.toBeVisible(),
    )

    await user.tab({
      shift: true,
    })
    await user.keyboard('{ArrowRight}')

    await waitFor(() =>
      expect(screen.getByTestId('chart-tooltip')).toBeVisible(),
    )
    expect(screen.getByTestId('chart-tooltip').textContent).toMatch(/^Wed/)
  })

  it('reaches a point where the previous period has no value', async () => {
    const user = userEvent.setup()

    renderChart({
      compare: COMPARE,
      data: [
        DAYS[0] ?? {},
        {
          current: 3400,
          day: 'Tue',
          refunds: 300,
        },
        DAYS[2] ?? {},
      ],
      valueFormat: (value) => `$${value}`,
    })

    await user.tab()
    await user.keyboard('{ArrowRight}')

    await waitFor(() =>
      expect(screen.getByTestId('chart-tooltip').textContent).toBe(
        'TueThis week$3400Refunds$300',
      ),
    )
  })

  it('leaves out of the tooltip a series with no value at that point', async () => {
    const user = userEvent.setup()

    renderChart({
      data: [
        {
          current: 1200,
          day: 'Mon',
        },
      ],
      valueFormat: (value) => `$${value}`,
    })

    await user.tab()

    expect((await screen.findByTestId('chart-tooltip')).textContent).toBe(
      'MonThis week$1200',
    )
  })

  it('steps back from the last point when the data shrinks under it', async () => {
    const user = userEvent.setup()
    const { rerender } = renderChart()

    await user.tab()
    await user.keyboard('{ArrowRight}{ArrowRight}')
    await waitFor(() =>
      expect(screen.getByTestId('chart-tooltip').textContent).toMatch(/^Wed/),
    )

    rerender(
      <Chart
        data={DAYS.slice(0, 1)}
        emptyText="No payments this week"
        loadingText="Loading gross volume"
        series={SERIES}
        title="Gross volume"
        type="line"
        xKey="day"
      />,
    )
    await user.keyboard('{ArrowLeft}')

    await waitFor(() =>
      expect(screen.getByTestId('chart-tooltip').textContent).toMatch(/^Mon/),
    )
  })

  it('keeps an open tooltip when the parent re-renders with equal props', async () => {
    const user = userEvent.setup()
    const view = (
      <Chart
        compare={{
          ...COMPARE,
        }}
        data={DAYS.map((row) => ({
          ...row,
        }))}
        emptyText="No payments this week"
        loadingText="Loading gross volume"
        series={SERIES.map((entry) => ({
          ...entry,
        }))}
        title="Gross volume"
        type="line"
        valueFormat={(value) => `$${value}`}
        xKey="day"
      />
    )
    const { rerender } = render(view)

    await user.tab()
    await user.keyboard('{ArrowRight}')
    await waitFor(() =>
      expect(screen.getByTestId('chart-tooltip').textContent).toMatch(/^Tue/),
    )

    // New arrays, objects and function — the same content.
    rerender(
      <Chart
        compare={{
          ...COMPARE,
        }}
        data={DAYS.map((row) => ({
          ...row,
        }))}
        emptyText="No payments this week"
        loadingText="Loading gross volume"
        series={SERIES.map((entry) => ({
          ...entry,
        }))}
        title="Gross volume"
        type="line"
        valueFormat={(value) => `$${value}`}
        xKey="day"
      />,
    )

    expect(screen.getByTestId('chart-tooltip')).toBeVisible()
    expect(screen.getByTestId('chart-tooltip').textContent).toMatch(/^Tue/)
  })

  it('repaints the Y axis when valueFormat changes', async () => {
    const { container, rerender } = renderChart({
      valueFormat: (value) => `$${value}`,
    })

    rerender(
      <Chart
        data={DAYS}
        emptyText="No payments this week"
        loadingText="Loading gross volume"
        series={SERIES}
        title="Gross volume"
        type="line"
        valueFormat={(value) => `€${value}`}
        xKey="day"
      />,
    )

    await waitFor(() =>
      expect(yTicksOf(container).every((tick) => tick.startsWith('€'))).toBe(
        true,
      ),
    )
  })

  it('writes labels into the tooltip as text, never as markup', async () => {
    const user = userEvent.setup()

    renderChart({
      data: [
        {
          current: 1,
          day: '<img src=x onerror=alert(1)>',
        },
        {
          current: 2,
          day: 'b',
        },
      ],
      series: [
        {
          key: 'current',
          label: '<b>bold</b>',
        },
      ],
    })

    await user.tab()
    await user.keyboard('{ArrowRight}{ArrowLeft}')

    const tooltip = await screen.findByTestId('chart-tooltip')

    expect(tooltip.querySelector('img, b')).toBeNull()
    expect(tooltip.textContent).toContain('<img src=x onerror=alert(1)>')
    expect(tooltip.textContent).toContain('<b>bold</b>')
  })

  it('names the figure and the plot with its title and summary', () => {
    const { container } = renderChart({
      description: 'Up 40% on last week, peaking on Tuesday.',
    })

    const figure = screen.getByRole('figure', {
      name: 'Gross volume',
    })

    expect(figure).toHaveAccessibleDescription(
      'Up 40% on last week, peaking on Tuesday.',
    )
    expect(container.querySelector('figcaption')?.className).toContain(
      'sr-only',
    )
    expect(
      screen.getByRole('application', {
        name: 'Gross volume',
      }),
    ).toHaveAccessibleDescription('Up 40% on last week, peaking on Tuesday.')
  })

  it('describes nothing when there is no summary', () => {
    renderChart()

    expect(
      screen.getByRole('figure', {
        name: 'Gross volume',
      }),
    ).not.toHaveAttribute('aria-describedby')
  })

  it('lists every series, the previous period last, when legend is on', () => {
    renderChart({
      compare: COMPARE,
      legend: true,
    })

    const legend = screen.getByTestId('chart-legend')
    const items = Array.from(legend.querySelectorAll('li'))

    expect(items.map((item) => item.textContent)).toEqual([
      'This week',
      'Refunds',
      'Last week',
    ])
    expect(
      items[1]?.querySelector<HTMLElement>('.chart-swatch')?.style.background,
    ).toBe('var(--chart-4)')
    expect(items[2]?.querySelector('.chart-swatch-compare')).not.toBeNull()
  })

  it('shows no legend unless asked', () => {
    renderChart()

    expect(screen.queryByTestId('chart-legend')).not.toBeInTheDocument()
  })

  it('holds a placeholder the height of the plot while loading', () => {
    const { container } = renderChart({
      height: 'lg',
      legend: true,
      loading: true,
    })

    expect(screen.getByTestId('chart-loading').className).toContain('h-80')
    expect(screen.getByRole('status')).toHaveTextContent('Loading gross volume')
    expect(screen.getByRole('status').className).toContain('sr-only')
    // No aria-busy: a live region inside a busy subtree is held back by some
    // screen readers, and the status already says the chart is loading.
    expect(screen.getByRole('figure')).not.toHaveAttribute('aria-busy')
    expect(container.querySelector('svg')).toBeNull()
    expect(screen.queryByTestId('chart-legend')).not.toBeInTheDocument()
  })

  it('draws once the data lands after loading', () => {
    const { container, rerender } = renderChart({
      loading: true,
    })

    rerender(
      <Chart
        data={DAYS}
        emptyText="No payments this week"
        loadingText="Loading gross volume"
        series={SERIES}
        title="Gross volume"
        type="line"
        xKey="day"
      />,
    )

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(strokes(container)).toEqual(['var(--chart-1)', 'var(--chart-4)'])
  })

  it('redraws when the data changes', () => {
    const { container, rerender } = renderChart()

    rerender(
      <Chart
        data={DAYS}
        emptyText="No payments this week"
        loadingText="Loading gross volume"
        series={[
          {
            color: 3,
            key: 'current',
            label: 'This week',
          },
        ]}
        title="Gross volume"
        type="line"
        xKey="day"
      />,
    )

    expect(strokes(container)).toEqual(['var(--chart-3)'])
  })

  it('says so in the same frame when there is no data', () => {
    const { container } = renderChart({
      data: [],
      emptyText: 'Nothing sold yet',
      height: 'sm',
      legend: true,
    })

    const empty = screen.getByTestId('chart-empty')

    expect(empty).toHaveTextContent('Nothing sold yet')
    expect(empty.className).toContain('h-40')
    expect(container.querySelector('svg')).toBeNull()
    expect(screen.queryByTestId('chart-legend')).not.toBeInTheDocument()
  })

  it.each([
    ['sm', 'h-40'],
    ['md', 'h-64'],
    ['lg', 'h-80'],
  ] as const)(
    'gives the %s plot its height and names it on the root',
    (height, expected) => {
      renderChart({
        height,
      })

      expect(screen.getByTestId('chart-plot').className).toContain(expected)
      expect(screen.getByTestId('chart')).toHaveAttribute('data-height', height)
    },
  )

  it('defaults to the md height', () => {
    renderChart()

    expect(screen.getByTestId('chart-plot').className).toContain('h-64')
  })

  it('publishes a class for every slot, and no slot without one', async () => {
    const user = userEvent.setup()
    const classes = new Set<string>()
    const collect = (container: HTMLElement) => {
      for (const element of container.querySelectorAll('[class]')) {
        for (const name of element.classList) {
          const isChartClass = /^chart(-|$)/.test(name)

          if (isChartClass) {
            classes.add(name)
          }
        }
      }
    }

    collect(
      renderChart({
        loading: true,
      }).container,
    )
    collect(
      renderChart({
        data: [],
      }).container,
    )

    const { container } = renderChart({
      compare: COMPARE,
      legend: true,
    })

    await user.tab()
    await user.keyboard('{ArrowRight}')
    await screen.findByTestId('chart-tooltip')
    collect(container)
    cleanup()

    // The donut's own slots: the hole over the plot, the share in the tooltip.
    const donut = renderDonut({
      centerLabel: '$5,000',
    })

    await user.tab()
    await screen.findByTestId('chart-tooltip')
    collect(donut.container)

    expect([...classes].sort()).toEqual(
      [...CHART_SLOTS].map((slot) => slotClass('chart', slot)).sort(),
    )
  })
})

describe('Chart (web) — donut', () => {
  it('draws one slice per positive row, painted with the tokens in order', () => {
    const { container } = renderDonut()

    expect(
      painted(container, 'fill').map((slice) => slice.getAttribute('fill')),
    ).toEqual([
      'var(--chart-1)',
      'var(--chart-2)',
      'var(--chart-3)',
      'var(--chart-4)',
    ])
    // No axis: no tick text anywhere in the plot.
    expect(axisText(container)).toEqual([])
  })

  it('lists the slices in the legend by default, each with its token', () => {
    renderDonut()

    const items = Array.from(
      screen.getByTestId('chart-legend').querySelectorAll('li'),
    )

    expect(items.map((item) => item.textContent)).toEqual([
      'Starter',
      'Pro',
      'Business',
      'Enterprise',
    ])
    expect(
      items.map(
        (item) =>
          item.querySelector<HTMLElement>('.chart-swatch')?.style.background,
      ),
    ).toEqual([
      'var(--chart-1)',
      'var(--chart-2)',
      'var(--chart-3)',
      'var(--chart-4)',
    ])
  })

  it('hides the legend when told to', () => {
    renderDonut({
      legend: false,
    })

    expect(screen.queryByTestId('chart-legend')).not.toBeInTheDocument()
  })

  it('shows the center label in the hole, over the plot', () => {
    renderDonut({
      centerLabel: (
        <>
          <span>$5,000</span>
          <span>total</span>
        </>
      ),
    })

    const center = screen.getByTestId('chart-center-label')

    expect(center).toHaveTextContent('$5,000total')
    expect(center.className).toContain('pointer-events-none')
    expect(center.parentElement?.className).toContain('chart-plot')
    expect(center.parentElement).toContainElement(
      screen.getByTestId('chart-plot'),
    )
  })

  it('draws no center label without one, nor on a chart that is not a donut', () => {
    renderDonut()
    renderChart({
      centerLabel: 'ignored',
    })

    expect(screen.queryByTestId('chart-center-label')).not.toBeInTheDocument()
  })

  it('gives the value through valueFormat and the share of the whole in the tooltip', async () => {
    const user = userEvent.setup()

    renderDonut({
      locale: 'en-US',
      valueFormat: (value) => `$${value}`,
    })

    await user.tab()

    const tooltip = await screen.findByTestId('chart-tooltip')

    expect(tooltip.textContent).toBe('StarterRevenue$100020%')
    expect(tooltip.querySelector('.chart-tooltip-share')?.textContent).toBe(
      '20%',
    )
  })

  it('writes the share in the locale', async () => {
    const user = userEvent.setup()

    renderDonut({
      data: [
        {
          plan: 'A',
          revenue: 1,
        },
        {
          plan: 'B',
          revenue: 7,
        },
      ],
      locale: 'pt-BR',
    })

    await user.tab()

    expect((await screen.findByTestId('chart-tooltip')).textContent).toBe(
      'ARevenue112,5%',
    )
  })

  it('walks the slices from the keyboard and stops at the ends', async () => {
    const user = userEvent.setup()

    renderDonut({
      valueFormat: (value) => `$${value}`,
    })

    await user.tab()
    await user.keyboard('{ArrowRight}')

    await waitFor(() =>
      expect(screen.getByTestId('chart-tooltip').textContent).toMatch(/^Pro/),
    )

    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}')

    await waitFor(() =>
      expect(screen.getByTestId('chart-tooltip').textContent).toMatch(
        /^Enterprise/,
      ),
    )

    await user.keyboard('{ArrowLeft}')

    await waitFor(() =>
      expect(screen.getByTestId('chart-tooltip').textContent).toMatch(
        /^Business/,
      ),
    )
  })

  it('keeps every slice painted while one is lifted', async () => {
    const user = userEvent.setup()
    const { container } = renderDonut()

    await user.tab()
    await user.keyboard('{ArrowRight}')
    await screen.findByTestId('chart-tooltip')

    // The lifted slice is drawn last, on top; the set of paints is unchanged.
    expect(
      painted(container, 'fill')
        .map((slice) => slice.getAttribute('fill'))
        .sort(),
    ).toEqual([
      'var(--chart-1)',
      'var(--chart-2)',
      'var(--chart-3)',
      'var(--chart-4)',
    ])
  })

  it('writes slice names into the tooltip as text, never as markup', async () => {
    const user = userEvent.setup()

    renderDonut({
      data: [
        {
          plan: '<img src=x onerror=alert(1)>',
          revenue: 1,
        },
      ],
    })

    await user.tab()

    const tooltip = await screen.findByTestId('chart-tooltip')

    expect(tooltip.querySelector('img')).toBeNull()
    expect(tooltip.textContent).toContain('<img src=x onerror=alert(1)>')
  })

  it('is empty when no row has a positive value', () => {
    const { container } = renderDonut({
      centerLabel: '$0',
      data: [
        {
          plan: 'Free',
          revenue: 0,
        },
      ],
    })

    expect(screen.getByTestId('chart-empty')).toHaveTextContent(
      'No revenue yet',
    )
    expect(container.querySelector('svg')).toBeNull()
    expect(screen.queryByTestId('chart-legend')).not.toBeInTheDocument()
    expect(screen.queryByTestId('chart-center-label')).not.toBeInTheDocument()
  })

  it('holds a placeholder the height of the plot while loading', () => {
    renderDonut({
      centerLabel: '$5,000',
      height: 'sm',
      loading: true,
    })

    expect(screen.getByTestId('chart-loading').className).toContain('h-40')
    expect(screen.getByRole('status')).toHaveTextContent(
      'Loading revenue by plan',
    )
    expect(screen.queryByTestId('chart-center-label')).not.toBeInTheDocument()
    expect(screen.queryByTestId('chart-legend')).not.toBeInTheDocument()
  })

  it('names its type on the root, and no orientation', () => {
    renderDonut()

    const root = screen.getByTestId('chart')

    expect(root).toHaveAttribute('data-type', 'donut')
    expect(root).not.toHaveAttribute('data-orientation')
  })
})

describe('Chart (web) — horizontal bars', () => {
  it('lists the rows down the left, the first on top, long names cut', () => {
    const { container } = renderRanking()
    const texts = Array.from(
      container.querySelectorAll<SVGTextElement>(
        '[data-testid="chart-plot"] svg text',
      ),
    )
    const rowLabels = texts.filter(
      (text) => !/^[\d,.]+$/.test(text.textContent ?? ''),
    )

    expect(rowLabels).toHaveLength(3)

    const [first] = rowLabels

    expect(first?.textContent).not.toBe(LONG_NAME)
    expect(first?.textContent?.endsWith('…')).toBe(true)
    expect(rowLabels.slice(1).map((text) => text.textContent)).toEqual([
      'Hotel Centro',
      'Hostel Sul',
    ])
  })

  it('renders the values along the bottom through valueFormat', () => {
    const { container } = renderRanking({
      valueFormat: (value) => `${value} bk`,
    })

    expect(
      axisText(container).filter((text) => text.endsWith(' bk')).length,
    ).toBeGreaterThan(1)
  })

  it('repaints the value axis along the bottom when valueFormat changes', async () => {
    const { container, rerender } = renderRanking({
      valueFormat: (value) => `${value} bk`,
    })

    rerender(
      <Chart
        data={RANKING}
        emptyText="No bookings yet"
        loadingText="Loading the ranking"
        orientation="horizontal"
        series={[
          {
            key: 'bookings',
            label: 'Bookings',
          },
        ]}
        title="Top properties"
        type="bar"
        valueFormat={(value) => `${value} res`}
        xKey="name"
      />,
    )

    await waitFor(() =>
      expect(
        axisText(container).filter((text) => text.endsWith(' res')).length,
      ).toBeGreaterThan(1),
    )
    expect(axisText(container).some((text) => text.endsWith(' bk'))).toBe(false)
  })

  it('carries the whole row name in the tooltip', async () => {
    const user = userEvent.setup()

    renderRanking()

    await user.tab()

    expect((await screen.findByTestId('chart-tooltip')).textContent).toBe(
      `${LONG_NAME}Bookings120`,
    )
  })

  it('walks the rows with up and down as well as left and right', async () => {
    const user = userEvent.setup()

    renderRanking()

    await user.tab()
    await user.keyboard('{ArrowDown}')

    await waitFor(() =>
      expect(screen.getByTestId('chart-tooltip').textContent).toMatch(
        /^Hotel Centro/,
      ),
    )

    await user.keyboard('{ArrowRight}')

    await waitFor(() =>
      expect(screen.getByTestId('chart-tooltip').textContent).toMatch(
        /^Hostel Sul/,
      ),
    )

    await user.keyboard('{ArrowUp}{ArrowUp}')

    await waitFor(() =>
      expect(screen.getByTestId('chart-tooltip').textContent).toMatch(
        /^Pousada/,
      ),
    )
  })

  it('leaves up and down alone on a standing chart', async () => {
    const user = userEvent.setup()

    renderChart()

    await user.tab()
    await screen.findByTestId('chart-tooltip')
    await user.keyboard('{ArrowDown}')

    expect(screen.getByTestId('chart-tooltip').textContent).toMatch(/^Mon/)
  })

  it('stacks lying bars', () => {
    const { container } = renderRanking({
      series: [
        {
          key: 'bookings',
          label: 'Bookings',
        },
        {
          key: 'bookings',
          label: 'Again',
        },
      ],
      stacked: true,
    })

    const fills = painted(container, 'fill').map((bar) =>
      bar.getAttribute('fill'),
    )

    expect(fills.filter((fill) => fill === 'var(--chart-1)')).toHaveLength(3)
    expect(fills.filter((fill) => fill === 'var(--chart-2)')).toHaveLength(3)
  })

  it.each(['vertical', 'horizontal'] as const)(
    'paints the hover band of a %s bar chart under the bars, not over them',
    async (orientation) => {
      const user = userEvent.setup()
      const { container } = renderRanking({
        orientation,
      })

      await user.tab()
      await screen.findByTestId('chart-tooltip')

      // `--muted` is opaque: drawn over the bars, it hid the row it marks.
      // The band lands a frame after the tooltip.
      await waitFor(() =>
        expect(
          painted(container, 'fill').map((path) => path.getAttribute('fill')),
        ).toEqual([
          'var(--muted)',
          'var(--chart-1)',
          'var(--chart-1)',
          'var(--chart-1)',
        ]),
      )
    },
  )

  it('names its type and orientation on the root', () => {
    renderRanking()

    expect(screen.getByTestId('chart')).toHaveAttribute('data-type', 'bar')
    expect(screen.getByTestId('chart')).toHaveAttribute(
      'data-orientation',
      'horizontal',
    )
  })

  it('names a standing bar chart vertical, and a line chart no orientation', () => {
    renderChart({
      type: 'bar',
    })

    expect(screen.getByTestId('chart')).toHaveAttribute(
      'data-orientation',
      'vertical',
    )

    cleanup()
    renderChart()

    expect(screen.getByTestId('chart')).not.toHaveAttribute('data-orientation')
  })
})
