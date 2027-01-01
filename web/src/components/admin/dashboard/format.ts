/** Yemen has a fixed UTC+3 offset; order times are shown in it for every viewer. */
const BUSINESS_TIMEZONE = 'Asia/Aden'
const LOCALE = 'ar-YE'

const count = new Intl.NumberFormat(LOCALE)
const compact = new Intl.NumberFormat(LOCALE, { notation: 'compact' })
// A trend date is a calendar day, not an instant: build and format it in UTC so
// the browser's timezone can never move it to another day.
const day = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', timeZone: 'UTC' })
const dateTime = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: BUSINESS_TIMEZONE,
})

export const formatCount = (value: number) => count.format(value)

export const formatCompact = (value: number) => compact.format(value)

export const formatDay = (date: string) => {
  const [year, month, dayOfMonth] = date.split('-').map(Number)
  return day.format(Date.UTC(year, month - 1, dayOfMonth))
}

export const formatDateTime = (instant: string) => dateTime.format(new Date(instant))
