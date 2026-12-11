const currencyFormatter = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
})

const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

export function formatCurrency(value) {
  return currencyFormatter.format(Number(value) || 0)
}

export function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return dateFormatter.format(date)
}

export function localDateValue(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

export function getPeriodRange(period) {
  const today = new Date()
  const endDate = localDateValue(today)
  let start

  if (period === 'day') {
    start = new Date(today)
  } else if (period === 'year') {
    start = new Date(today.getFullYear(), 0, 1)
  } else {
    start = new Date(today.getFullYear(), today.getMonth(), 1)
  }

  return { start_date: localDateValue(start), end_date: endDate }
}

export function initials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase() || '')
    .join('') || 'U'
}
