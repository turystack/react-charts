/**
 * The function every value the reader sees goes through: `valueFormat` when
 * the app gives one, otherwise the number grouped for `locale` (`undefined`
 * lets Intl use the runtime's default).
 */
export function valueFormatter(
  valueFormat: ((value: number) => string) | undefined,
  locale: string | undefined,
): (value: number) => string {
  if (valueFormat) {
    return valueFormat
  }

  const numberFormat = new Intl.NumberFormat(locale)

  return (value) => numberFormat.format(value)
}

/**
 * A slice's part of the whole as the reader sees it — "42%", "12,5%" — in
 * `locale`, to one decimal at most.
 */
export function shareFormatter(
  locale: string | undefined,
): (share: number) => string {
  const percentFormat = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
    style: 'percent',
  })

  return (share) => percentFormat.format(share)
}
