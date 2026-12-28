import type { EChartsCoreOption, EChartsType } from 'echarts/core'
import { type RefObject, useEffect, useRef } from 'react'

import { initChart } from './echarts'

/** Whether marks should animate in: not for readers who asked for less motion. */
export function prefersMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false
  }

  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Mounts an ECharts instance in `host` while `enabled`, keeps it the size of
 * the host, and replaces its option whenever `option` changes. The page's
 * font is handed to ECharts, which would otherwise draw axis text in its
 * own `sans-serif`.
 */
export function useEcharts(
  host: RefObject<HTMLElement | null>,
  option: EChartsCoreOption,
  enabled = true,
): RefObject<EChartsType | null> {
  const chart = useRef<EChartsType | null>(null)

  useEffect(() => {
    const element = host.current

    if (!enabled || !element) {
      return
    }

    const { height, width } = element.getBoundingClientRect()
    const instance = initChart(element, null, {
      height: height || undefined,
      renderer: 'svg',
      width: width || undefined,
    })

    chart.current = instance

    const observer =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(([entry]) => {
            if (entry && entry.contentRect.width > 0) {
              instance.resize({
                height: entry.contentRect.height,
                width: entry.contentRect.width,
              })
            }
          })

    observer?.observe(element)

    return () => {
      observer?.disconnect()
      instance.dispose()
      chart.current = null
    }
  }, [enabled, host])

  useEffect(() => {
    const element = host.current
    const instance = chart.current

    if (!enabled || !element || !instance) {
      return
    }

    const fontFamily = getComputedStyle(element).fontFamily

    instance.setOption(
      {
        ...option,
        textStyle: {
          fontFamily: fontFamily || undefined,
        },
      },
      {
        notMerge: true,
      },
    )
  }, [enabled, host, option])

  return chart
}
