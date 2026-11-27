const JAKARTA_TIMEZONE = 'Asia/Jakarta'

export function getJakartaDateString(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: JAKARTA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

export function getJakartaMonthString(date = new Date()) {
  return getJakartaDateString(date).slice(0, 7)
}

export function getJakartaDateParts(date = new Date()) {
  const [year, month, day] = getJakartaDateString(date).split('-').map(Number)
  return { year, month, day }
}
