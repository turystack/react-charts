import { describe, expect, it } from 'vitest'

import * as Web from '../src/web/index'

describe('@turystack/react-charts public API', () => {
  it('exports the two components, and the slots a theme reaches', () => {
    expect(Object.keys(Web).sort()).toEqual([
      'CHART_SLOTS',
      'Chart',
      'SPARKLINE_SLOTS',
      'Sparkline',
      'slotClass',
    ])
    expect(Web.Chart).toBeTypeOf('function')
    expect(Web.Sparkline).toBeTypeOf('function')
  })
})
