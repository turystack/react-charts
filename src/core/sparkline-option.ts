import type { BarSeriesOption, LineSeriesOption } from 'echarts/charts'
import type { GridComponentOption } from 'echarts/components'
import type { ComposeOption } from 'echarts/core'

import { SMOOTH } from './chart-option'
import type { SparklineVariant } from './sparkline.types'

export type SparklineOption = ComposeOption<
  BarSeriesOption | GridComponentOption | LineSeriesOption
>

export type SparklineOptionInput = {
  /** `currentColor`: the marks take the tile's text colour. */
  color: string
  data: number[]
  variant: SparklineVariant
}

/**
 * A trend with nothing around it: no axes, no tooltip, no animation, no
 * hover — a dashboard renders many of them.
 */
export function sparklineOption({
  color,
  data,
  variant,
}: SparklineOptionInput): SparklineOption {
  const series: BarSeriesOption | LineSeriesOption =
    variant === 'bar'
      ? {
          data,
          itemStyle: {
            borderRadius: 1,
            color,
          },
          type: 'bar',
        }
      : {
          areaStyle:
            variant === 'area'
              ? {
                  color,
                  opacity: 0.2,
                }
              : undefined,
          data,
          lineStyle: {
            color,
            width: 1.5,
          },
          smooth: SMOOTH,
          symbol: 'none',
          type: 'line',
        }

  return {
    animation: false,
    grid: {
      bottom: 2,
      left: 2,
      right: 2,
      top: 2,
    },
    series: [
      {
        ...series,
        silent: true,
      },
    ],
    xAxis: {
      // Edge to edge for a line or area, as Recharts' point scale drew it;
      // bars sit in bands.
      boundaryGap: variant === 'bar',
      data: data.map((_, index) => index),
      show: false,
      type: 'category',
    },
    yAxis: {
      // Bars grow from zero, so the smallest value is still a bar; a line
      // spans its own range, so a flat-ish trend still shows its shape.
      max: 'dataMax',
      min:
        variant === 'bar'
          ? (extent: { min: number }) => Math.min(0, extent.min)
          : 'dataMin',
      show: false,
      type: 'value',
    },
  }
}
