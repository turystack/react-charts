/**
 * Sparkline
 *
 * A trend with no axes, sized to sit beside the number in a KPI tile.
 *
 * Behavior:
 * - Draws `data` in order as a line, an area or bars, filling the width of
 *   its container
 * - `trend` picks the colour the way a signed number is coloured elsewhere in
 *   the product: up is `--success`, down is `--destructive`, neutral (default) is
 *   `--muted-foreground`. The marks paint with `currentColor`, so the tile
 *   can never show a trend in a colour its text would not have
 * - Decorative by default: the figure beside it already says the number, so
 *   the sparkline is hidden from assistive tech. Give it `label` and it
 *   becomes one image with that name
 * - No tooltip, no animation, no focus stop: a dashboard renders many of them
 * - An empty `data` keeps the space and draws nothing
 *
 * Implementation:
 * - <Sparkline data={[4, 6, 5, 9, 12]} trend="up" />
 * - <Sparkline data={weekly} variant="bar" height="sm" label="Bookings, last 8 weeks, rising" />
 *
 * Dependencies: echarts
 */

export type SparklineVariant = 'line' | 'area' | 'bar'

export type SparklineTrend = 'up' | 'down' | 'neutral'

export type SparklineHeight = 'xs' | 'sm'

export type SparklineProps = {
  data: number[] // the values, oldest first (required)
  height?: SparklineHeight // xs (24px) or sm (40px); default xs
  label?: string // makes it an image with this accessible name
  trend?: SparklineTrend // colour of the marks; default neutral
  variant?: SparklineVariant // line, area or bar; default line
}
