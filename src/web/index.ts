import '../index.css'

export type {
  ChartColor,
  ChartCompare,
  ChartHeight,
  ChartOrientation,
  ChartProps,
  ChartSeries,
  ChartType,
} from '../core/chart.types'
// What a theme can reach: one `chart-*` / `sparkline` class per slot.
export {
  CHART_SLOTS,
  type ChartSlot,
  SPARKLINE_SLOTS,
  type SparklineSlot,
  slotClass,
} from '../core/slots'
export type {
  SparklineHeight,
  SparklineProps,
  SparklineTrend,
  SparklineVariant,
} from '../core/sparkline.types'
export { Chart } from './chart'
export { Sparkline } from './sparkline'
