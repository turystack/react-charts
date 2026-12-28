import { render } from '@testing-library/react'
import type { EChartsCoreOption } from 'echarts/core'
import { useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const instance = vi.hoisted(() => ({
  dispose: vi.fn(),
  resize: vi.fn(),
  setOption: vi.fn(),
}))
const initChart = vi.hoisted(() => vi.fn(() => instance))

vi.mock('./echarts', () => ({ initChart }))

import { prefersMotion, useEcharts } from './use-echarts'

type Resized = { contentRect: { height: number; width: number } }

let observers: {
  disconnect: ReturnType<typeof vi.fn>
  notify: (entries: Resized[]) => void
  observe: ReturnType<typeof vi.fn>
}[] = []

class ObserverStub {
  disconnect = vi.fn()
  observe = vi.fn()

  constructor(readonly notify: (entries: Resized[]) => void) {
    observers.push(this)
  }
}

function Host({
  enabled,
  option,
}: {
  enabled?: boolean
  option: EChartsCoreOption
}) {
  const host = useRef<HTMLDivElement>(null)
  useEcharts(host, option, enabled)

  return <div data-testid="host" ref={host} />
}

beforeEach(() => {
  observers = []
  vi.clearAllMocks()
  vi.stubGlobal('ResizeObserver', ObserverStub)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('useEcharts', () => {
  it('starts the chart at the size of its host', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      height: 200,
      width: 640,
    } as DOMRect)

    const { getByTestId } = render(<Host option={{ series: [] }} />)

    expect(initChart).toHaveBeenCalledWith(getByTestId('host'), null, {
      height: 200,
      renderer: 'svg',
      width: 640,
    })
    expect(observers[0]?.observe).toHaveBeenCalledWith(getByTestId('host'))
  })

  it('follows the size of the host, but not down to nothing when it is hidden', () => {
    render(<Host option={{ series: [] }} />)

    observers[0]?.notify([{ contentRect: { height: 100, width: 300 } }])
    observers[0]?.notify([{ contentRect: { height: 0, width: 0 } }])
    observers[0]?.notify([])

    expect(instance.resize).toHaveBeenCalledTimes(1)
    expect(instance.resize).toHaveBeenCalledWith({ height: 100, width: 300 })
  })

  it('replaces the option without starting another chart', () => {
    const { rerender } = render(<Host option={{ series: [1] }} />)

    rerender(<Host option={{ series: [2] }} />)

    expect(initChart).toHaveBeenCalledTimes(1)
    expect(instance.setOption).toHaveBeenLastCalledWith(
      expect.objectContaining({ series: [2] }),
      { notMerge: true },
    )
  })

  it('stops observing and disposes the chart on unmount', () => {
    const { unmount } = render(<Host option={{ series: [] }} />)

    unmount()

    expect(observers[0]?.disconnect).toHaveBeenCalledTimes(1)
    expect(instance.dispose).toHaveBeenCalledTimes(1)
  })

  it('starts nothing while disabled', () => {
    render(<Host enabled={false} option={{ series: [] }} />)

    expect(initChart).not.toHaveBeenCalled()
    expect(instance.setOption).not.toHaveBeenCalled()
  })

  it('draws where the browser has no ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined)

    const { unmount } = render(<Host option={{ series: [] }} />)

    expect(instance.setOption).toHaveBeenCalledTimes(1)
    expect(() => unmount()).not.toThrow()
  })
})

describe('prefersMotion', () => {
  it.each([
    [true, false],
    [false, true],
  ])('when reduced motion is %s, is %s', (matches, expected) => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches })),
    )

    expect(prefersMotion()).toBe(expected)
  })

  it('animates nothing where the preference cannot be read', () => {
    vi.stubGlobal('matchMedia', undefined)

    expect(prefersMotion()).toBe(false)
  })
})
