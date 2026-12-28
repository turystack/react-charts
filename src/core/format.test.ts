import { describe, expect, it } from 'vitest'

import { valueFormatter } from './format'

describe('valueFormatter', () => {
  it('uses the app’s valueFormat when given', () => {
    expect(valueFormatter((value) => `$${value}`, 'pt-BR')(1500)).toBe('$1500')
  })

  it('groups thousands for the locale', () => {
    expect(valueFormatter(undefined, 'en-US')(1234567)).toBe('1,234,567')
    expect(valueFormatter(undefined, 'pt-BR')(1234567)).toBe('1.234.567')
  })
})
