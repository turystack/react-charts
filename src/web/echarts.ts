import { BarChart, LineChart, PieChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { init, use } from 'echarts/core'
import { SVGRenderer } from 'echarts/renderers'

let registered = false

/**
 * `echarts.init` with the charts the two components draw registered first.
 *
 * Registering inside the call, not at the top of the module: the package
 * declares itself free of side effects, and a bare top-level `use()` is
 * exactly what a bundler drops on that promise — it did, in this package's
 * own build, and every chart came out empty.
 *
 * Only what is drawn is registered — bars, lines, the donut's pie, the grid
 * and the tooltip — so the rest of ECharts stays out of the consumer's
 * bundle. SVG, not canvas: the marks keep `var(--chart-1)` as
 * their paint, so a theme or a dark-mode switch repaints them with no
 * setOption.
 */
export function initChart(
  ...args: Parameters<typeof init>
): ReturnType<typeof init> {
  if (!registered) {
    use([
      BarChart,
      GridComponent,
      LineChart,
      PieChart,
      SVGRenderer,
      TooltipComponent,
    ])
    registered = true
  }

  return init(...args)
}
