/**
 * Chart
 *
 * A figure over time — revenue by day, bookings by week — drawn as a line, an
 * area or bars, with the option to lay the previous period under it the way
 * a payments overview does. Also a ranking (bars on their side) and a donut
 * (how a whole splits into categories — revenue by plan).
 *
 * Behavior:
 * - Drawn in the DOM by ECharts, from one option built out of the props
 * - Colours are token indexes, never colour strings: series `color: 1…5`
 *   paints with `var(--chart-1…5)`; without one, series take 1, 2, 3… in
 *   order. Grid, axes and tooltip use `--border`, `--muted-foreground` and
 *   `--popover`, so light and dark follow the host theme with no prop
 * - `compare` draws one more series from `compare.key` in the muted colour —
 *   dashed on a line or area chart, a faint bar on a bar chart — and is never
 *   stacked, so "this period vs previous period" reads at a glance
 * - `stacked` piles the series (area and bar); a line chart ignores it
 * - `orientation="horizontal"` (bar only) lays the bars on their side for a
 *   ranking: the rows run down the Y axis, the first on top, and the values
 *   along the X axis. A label longer than the axis allows is cut with "…"; the
 *   tooltip carries it whole. Stacking and `compare` work as standing up
 * - `type="donut"` splits a whole into the rows of `data`: `xKey` names each
 *   slice and the first entry of `series` holds its value (more entries,
 *   `compare` and `stacked` are ignored). Slices take the five tokens in row
 *   order, 1, 2, 3…; a row with no positive value is left out, and with none
 *   at all the chart is empty. The legend lists the slices and is on unless
 *   `legend={false}`; the tooltip gives the value and its share of the whole.
 *   `centerLabel` sits in the hole — the total, say
 * - `valueFormat` renders every value the reader sees: the Y axis ticks and
 *   the tooltip. Without it numbers are grouped for `locale`, which defaults
 *   to the document's `<html lang>` (the app's language, not the browser's)
 * - `loading` holds a placeholder the size of the chart, so the page does not
 *   jump when the data lands, and announces `loadingText` (visually hidden,
 *   role="status"); `data` empty shows `emptyText` in the same frame
 * - `emptyText` and `loadingText` are required: the package carries no i18n,
 *   so the app passes its own words and neither state can end up silent
 * - `title` is required: it names the figure for assistive tech (visually
 *   hidden), with `description` as the longer summary. The plot is
 *   keyboard-focusable and the arrow keys walk the tooltip through the points
 *   (the slices of a donut; up and down also walk a ranking's rows)
 * - Restyled through slots (listed in src/core/slots.ts): each painted
 *   element publishes a `chart-*` class
 *
 * Implementation:
 * - <Chart title="Gross volume" type="area" data={days} xKey="day" series={[{ key: 'current', label: 'This month' }]} compare={{ key: 'previous', label: 'Last month' }} valueFormat={(v) => money.format(v)} emptyText="No payments this month" loadingText="Loading gross volume" />
 * - <Chart title="Bookings by channel" type="bar" stacked legend data={weeks} xKey="week" series={[{ key: 'web', label: 'Web', color: 1 }, { key: 'app', label: 'App', color: 2 }]} locale="pt-BR" emptyText="Nenhuma reserva" loadingText="Carregando reservas" />
 * - <Chart title="Top properties" type="bar" orientation="horizontal" data={properties} xKey="name" series={[{ key: 'bookings', label: 'Bookings' }]} emptyText="No bookings yet" loadingText="Loading the ranking" />
 * - <Chart title="Revenue by plan" type="donut" data={plans} xKey="plan" series={[{ key: 'revenue', label: 'Revenue' }]} centerLabel={money.format(total)} valueFormat={(v) => money.format(v)} emptyText="No revenue yet" loadingText="Loading revenue" />
 *
 * Dependencies: echarts
 */

import type { ReactNode } from 'react'

export type ChartType = 'line' | 'area' | 'bar' | 'donut'

export type ChartOrientation = 'vertical' | 'horizontal'

export type ChartColor = 1 | 2 | 3 | 4 | 5

export type ChartHeight = 'sm' | 'md' | 'lg'

export type ChartSeries = {
  color?: ChartColor // token index: paints with var(--chart-N)
  key: string // the field of each data row this series reads (required)
  label: string // name in the tooltip and legend (required)
}

export type ChartCompare = {
  key: string // the field holding the previous period's value (required)
  label: string // name in the tooltip and legend, e.g. "Last month" (required)
}

export type ChartProps = {
  centerLabel?: ReactNode // donut only: shown in the hole, e.g. the total
  compare?: ChartCompare // the previous period, drawn muted under the series
  data: Record<string, unknown>[] // one row per point on the X axis (required)
  description?: string // longer text alternative: what the figure shows
  emptyText: string // what the frame says when data is empty (required)
  height?: ChartHeight // plot height; default md
  legend?: boolean // lists every series (donut: slice) under the plot; donut default on
  loading?: boolean // renders a placeholder the size of the plot
  loadingText: string // announced while loading, visually hidden (required)
  locale?: string // BCP 47 tag for grouping; default <html lang>
  orientation?: ChartOrientation // bar only: horizontal ranks rows down the Y axis; default vertical
  series: ChartSeries[] // what is drawn, in order (required)
  stacked?: boolean // piles area and bar series on top of each other
  title: string // names the figure for assistive tech (required)
  type: ChartType // line, area, bar or donut (required)
  valueFormat?: (value: number) => string // renders value ticks and tooltip values
  xKey: string // the field of each data row on the category axis, or naming each slice (required)
}
