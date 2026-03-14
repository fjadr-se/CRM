export function initialsFromUser(user) {
  return [user?.firstName, user?.lastName]
    .filter(Boolean)
    .map(name => name[0])
    .join('')
    .toUpperCase() || user?.username?.[0]?.toUpperCase() || 'U'
}

export function formatKr(value) {
  return `${new Intl.NumberFormat('sv-SE').format(Number(value || 0))} kr`
}

export function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('sv-SE')
}

export function formatDateTime(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('sv-SE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export function containsText(value, query) {
  return String(value || '').toLowerCase().includes(String(query || '').toLowerCase())
}

export function buildInvoiceNumber() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const random = Math.floor(100 + Math.random() * 900)
  return `INV-${year}${month}-${random}`
}

export function toDateOnly(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function daysUntil(value, from = new Date()) {
  const target = toDateOnly(value)
  const base = toDateOnly(from)
  if (!target || !base) return null
  return Math.round((target.getTime() - base.getTime()) / (1000 * 60 * 60 * 24))
}

export function startOfCurrentWeek(from = new Date()) {
  const base = toDateOnly(from)
  if (!base) return null
  const day = base.getDay()
  const offset = day === 0 ? -6 : 1 - day
  const start = new Date(base)
  start.setDate(base.getDate() + offset)
  return start
}
