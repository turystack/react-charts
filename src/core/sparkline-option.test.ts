import type { BarSeriesOption, LineSeriesOption } from 'echarts/charts'
import { describe, expect, it } from 'vitest'

import { sparklineOption } from './sparkline-option'

const WEEK = [4, 6, 5, 9, 12]

function build(variant: 'area' | 'bar' | 'line') {
  const option = sparklineOption({
    color: 'currentColor',
    data: WEEK,
    variant,
  })
  const [series] = option.series as (BarSeriesOption | LineSeriesOption)[]

  return {
    option,
    series,
  }
}

describe('sparklineOption', () => {
  it('draws a line in the given colour, with no fill and no points', () => {
    const { series } = build('line')

    expect(series).toMatchObject({
      data: WEEK,
      lineStyle: {
        color: 'currentColor',
      },
      symbol: 'none',
      type: 'line',
    })
    expect((series as LineSeriesOption).areaStyle).toBeUndefined()
  })

  it('fills the area under the trend with the same colour', () => {
    const { series } = build('area')

    expect((series as LineSeriesOption).areaStyle).toEqual({
      color: 'currentColor',
      opacity: 0.2,
    })
  })

  it('draws one bar per value', () => {
    const { series } = build('bar')

    expect(series).toMatchObject({
      data: WEEK,
      itemStyle: {
        color: 'currentColor',
      },
      type: 'bar',
    })
  })

  it('grows bars from zero, so the smallest value is still a bar', () => {
    const { option } = build('bar')
    const axis = option.yAxis as {
      min: (extent: { min: number }) => number
    }

    expect(
      axis.min({
        min: 4,
      }),
    ).toBe(0)
    expect(
      axis.min({
        min: -3,
      }),
    ).toBe(-3)
  })

  it('spans a line over its own range', () => {
    expect(build('line').option.yAxis).toMatchObject({
      max: 'dataMax',
      min: 'dataMin',
    })
  })

  it('runs a line edge to edge, and sets bars in bands', () => {
    expect(build('line').option.xAxis).toMatchObject({
      boundaryGap: false,
    })
    expect(build('area').option.xAxis).toMatchObject({
      boundaryGap: false,
    })
    expect(build('bar').option.xAxis).toMatchObject({
      boundaryGap: true,
    })
  })

  it('has no axes, no animation and no hover', () => {
    const { option, series } = build('line')

    expect(option.animation).toBe(false)
    expect(option.xAxis).toMatchObject({
      show: false,
    })
    expect(option.yAxis).toMatchObject({
      show: false,
    })
    expect(series?.silent).toBe(true)
    expect(option).not.toHaveProperty('tooltip')
  })
})
