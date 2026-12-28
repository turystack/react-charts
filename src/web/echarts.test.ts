import { beforeEach, describe, expect, it, vi } from 'vitest'

const core = vi.hoisted(() => ({
  init: vi.fn(() => 'instance'),
  use: vi.fn(),
}))

vi.mock('echarts/core', () => core)

describe('initChart (web)', () => {
  beforeEach(() => {
    vi.resetModules()
    core.init.mockClear()
    core.use.mockClear()
  })

  it('registers the bar, line and pie charts, the grid, the tooltip and SVG — once', async () => {
    const { BarChart, LineChart, PieChart } = await import('echarts/charts')
    const { GridComponent, TooltipComponent } = await import(
      'echarts/components'
    )
    const { SVGRenderer } = await import('echarts/renderers')
    const { initChart } = await import('./echarts')
    const element = document.createElement('div')

    initChart(element, null)
    initChart(element, null)

    expect(core.use).toHaveBeenCalledTimes(1)
    expect(core.use.mock.calls[0]?.[0]).toEqual([
      BarChart,
      GridComponent,
      LineChart,
      PieChart,
      SVGRenderer,
      TooltipComponent,
    ])
  })
})
