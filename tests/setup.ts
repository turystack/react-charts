import '@testing-library/jest-dom/vitest'

import { cleanup } from '@testing-library/react'
import { afterEach, beforeAll, vi } from 'vitest'

afterEach(cleanup)

beforeAll(() => {
  // jsdom has no layout engine. The web components size ECharts from the
  // host's bounding box and then listen to a ResizeObserver; with both at
  // zero ECharts draws nothing and there is no contract left to assert.
  // Every element reports a 600×240 box, the observer is inert.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )

  HTMLElement.prototype.getBoundingClientRect = () =>
    ({
      bottom: 240,
      height: 240,
      left: 0,
      right: 600,
      toJSON: () => ({}),
      top: 0,
      width: 600,
      x: 0,
      y: 0,
    }) as DOMRect

  // ECharts measures axis text on a canvas, which jsdom does not implement
  // (it logs "Not implemented" and returns null). Returning null outright
  // sends zrender to its own width estimate, without the noise.
  HTMLCanvasElement.prototype.getContext = (() =>
    null) as unknown as HTMLCanvasElement['getContext']

  // The charts animate their marks in unless the reader asked for reduced
  // motion, and jsdom never advances the frames. The test browser asks for
  // it, so every mark is drawn in its final shape.
  window.matchMedia = (query: string) =>
    ({
      addEventListener: () => {},
      addListener: () => {},
      dispatchEvent: () => false,
      matches: query.includes('prefers-reduced-motion: reduce'),
      media: query,
      onchange: null,
      removeEventListener: () => {},
      removeListener: () => {},
    }) as MediaQueryList
})
