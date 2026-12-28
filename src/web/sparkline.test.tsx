import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Sparkline } from './sparkline'

const WEEK = [4, 6, 5, 9, 12]

function marks(container: HTMLElement, attribute: 'fill' | 'stroke') {
  return Array.from(
    container.querySelectorAll<SVGPathElement>(
      `svg path[${attribute}="currentColor"]`,
    ),
  )
}

describe('Sparkline (web)', () => {
  it('draws a line in the colour of its text by default', () => {
    const { container } = render(<Sparkline data={WEEK} />)

    expect(marks(container, 'stroke')).toHaveLength(1)
    expect(marks(container, 'stroke')[0]?.getAttribute('d')).toBeTruthy()
    expect(marks(container, 'fill')).toHaveLength(0)
  })

  it('fills the area under the trend with the same colour', () => {
    const { container } = render(<Sparkline data={WEEK} variant="area" />)

    expect(marks(container, 'fill')).toHaveLength(1)
    expect(marks(container, 'fill')[0]).toHaveAttribute('fill-opacity', '0.2')
    expect(marks(container, 'stroke')).toHaveLength(1)
  })

  it('draws one bar per value', () => {
    const { container } = render(<Sparkline data={WEEK} variant="bar" />)

    expect(marks(container, 'fill')).toHaveLength(WEEK.length)
    expect(marks(container, 'stroke')).toHaveLength(0)
  })

  it('grows bars from zero, so the smallest value is still a bar', () => {
    const { container } = render(<Sparkline data={[4, 8]} variant="bar" />)

    // Each bar is a rounded rectangle path: its height is the span of the
    // y coordinates its M and L commands visit.
    const heights = marks(container, 'fill').map((bar) => {
      const ys = Array.from(
        (bar.getAttribute('d') ?? '').matchAll(/[ML]-?[\d.]+ (-?[\d.]+)/g),
        ([, y]) => Number(y),
      )

      return Math.max(...ys) - Math.min(...ys)
    })

    expect(heights[0]).toBeGreaterThan(0)
    expect(heights[1]).toBeCloseTo((heights[0] ?? 0) * 2, 0)
  })

  it.each([
    ['up', 'text-success'],
    ['down', 'text-destructive'],
    ['neutral', 'text-muted-foreground'],
  ] as const)('colours a %s trend with %s', (trend, expected) => {
    render(<Sparkline data={WEEK} trend={trend} />)

    const root = screen.getByTestId('sparkline')

    expect(root.className).toContain(expected)
    expect(root.className).toContain(`sparkline-${trend}`)
    expect(root).toHaveAttribute('data-trend', trend)
    expect(root.className).not.toMatch(/\b(green|red|emerald)-\d|dark:/)
  })

  it('is neutral when no trend is given', () => {
    render(<Sparkline data={WEEK} />)

    expect(screen.getByTestId('sparkline').className).toContain(
      'text-muted-foreground',
    )
  })

  it.each([
    ['xs', 'h-6'],
    ['sm', 'h-10'],
  ] as const)('takes the %s height', (height, expected) => {
    render(<Sparkline data={WEEK} height={height} />)

    expect(screen.getByTestId('sparkline').className).toContain(expected)
    expect(screen.getByTestId('sparkline')).toHaveAttribute(
      'data-height',
      height,
    )
  })

  it('is decorative and out of the tab order by default', () => {
    const { container } = render(<Sparkline data={WEEK} />)

    const root = screen.getByTestId('sparkline')

    expect(root).toHaveAttribute('aria-hidden', 'true')
    expect(root).not.toHaveAttribute('role')
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(container.querySelector('[tabindex]')).toBeNull()
  })

  it('becomes one named image when given a label', () => {
    render(<Sparkline data={WEEK} label="Bookings, last 5 weeks, rising" />)

    const image = screen.getByRole('img', {
      name: 'Bookings, last 5 weeks, rising',
    })

    expect(image).not.toHaveAttribute('aria-hidden')
  })

  it('keeps its space and draws nothing without data', () => {
    const { container } = render(<Sparkline data={[]} height="sm" />)

    expect(screen.getByTestId('sparkline').className).toContain('h-10')
    expect(container.querySelector('svg')).toBeNull()
  })
})
