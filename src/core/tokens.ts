/**
 * The colours the option builders paint with, named after react-ui's custom
 * properties (`chart1` is `--chart-1`, `mutedForeground` is
 * `--muted-foreground`). The host theme decides their values.
 */
export type ChartPalette = {
  background: string // behind the plot: rings the active point
  border: string // grid lines and the empty frame
  chart1: string
  chart2: string
  chart3: string
  chart4: string
  chart5: string
  muted: string // loading placeholder, bar hover band
  mutedForeground: string // axis text, the previous period
}

/** The web palette: every colour is the host's custom property. */
export const CSS_PALETTE: ChartPalette = {
  background: 'var(--background)',
  border: 'var(--border)',
  chart1: 'var(--chart-1)',
  chart2: 'var(--chart-2)',
  chart3: 'var(--chart-3)',
  chart4: 'var(--chart-4)',
  chart5: 'var(--chart-5)',
  muted: 'var(--muted)',
  mutedForeground: 'var(--muted-foreground)',
}
