/**
 * The restyling surface of each component: every slot is a class
 * (`chart-legend-item`), derived from the name the way react-ui derives its
 * own, and a theme overrides that class.
 */

export const CHART_SLOTS = [
  'root',
  'plot',
  'frame',
  'centerLabel',
  'skeleton',
  'empty',
  'legend',
  'legendItem',
  'swatch',
  'swatchCompare',
  'caption',
  'loadingText',
  'tooltip',
  'tooltipLabel',
  'tooltipRow',
  'tooltipName',
  'tooltipValue',
  'tooltipShare',
] as const

export const SPARKLINE_SLOTS = ['root'] as const

export type ChartSlot = (typeof CHART_SLOTS)[number]

export type SparklineSlot = (typeof SPARKLINE_SLOTS)[number]

/** `legendItem` → `chart-legend-item`: the class a slot publishes. */
export function slotClass(component: string, slot: string): string {
  return slot === 'root'
    ? component
    : `${component}-${slot.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`
}
