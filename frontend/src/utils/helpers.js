import { clsx } from 'clsx'

// ── className merge ───────────────────────────────────────
export function cn(...inputs) {
  return clsx(inputs)
}

// ── Currency ──────────────────────────────────────────────
export function formatCurrency(amount, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount)
}

export function formatCurrencyCompact(amount) {
  if (Math.abs(amount) >= 1000) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(amount)
  }
  return formatCurrency(amount)
}

// ── Dates ─────────────────────────────────────────────────
export function formatDate(date, options = {}) {
  if (!date) return ''
  const d = new Date(date)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...options,
  }).format(d)
}

export function formatRelative(date) {
  if (!date) return ''
  const now = new Date()
  const d   = new Date(date)
  const diffMs = now - d
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays  = Math.floor(diffHours / 24)

  if (diffMins < 1)    return 'just now'
  if (diffMins < 60)   return `${diffMins}m ago`
  if (diffHours < 24)  return `${diffHours}h ago`
  if (diffDays === 1)  return 'yesterday'
  if (diffDays < 7)    return `${diffDays}d ago`
  return formatDate(date)
}

export function formatTime(date) {
  if (!date) return ''
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(date))
}

export function getWeekStart(date = new Date()) {
  const d = new Date(date)
  const day = d.getDay()
  d.setDate(d.getDate() - day + (day === 0 ? -6 : 1))
  d.setHours(0, 0, 0, 0)
  return d
}

export function isToday(date) {
  const d = new Date(date)
  const today = new Date()
  return d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear()
}

export function isDueSoon(date) {
  if (!date) return false
  const d = new Date(date)
  const now = new Date()
  const diff = d - now
  return diff > 0 && diff < 3 * 24 * 60 * 60 * 1000
}

export function isOverdue(date) {
  if (!date) return false
  return new Date(date) < new Date()
}

// ── String ────────────────────────────────────────────────
export function initials(name = '') {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export function truncate(str, n = 60) {
  if (!str) return ''
  return str.length > n ? str.slice(0, n) + '…' : str
}

export function capitalize(str = '') {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
}

export function slugify(str = '') {
  return str.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '')
}

// ── Numbers ───────────────────────────────────────────────
export function percentage(value, total) {
  if (!total) return 0
  return Math.min(100, Math.round((value / total) * 100))
}

export function formatNumber(n) {
  return new Intl.NumberFormat('en-US').format(n)
}

// ── Colors for member avatars ─────────────────────────────
const AVATAR_PALETTES = [
  { bg: 'bg-purple-100', text: 'text-purple-800' },
  { bg: 'bg-emerald-100',text: 'text-emerald-800' },
  { bg: 'bg-amber-100',  text: 'text-amber-800' },
  { bg: 'bg-blue-100',   text: 'text-blue-800' },
  { bg: 'bg-rose-100',   text: 'text-rose-800' },
  { bg: 'bg-teal-100',   text: 'text-teal-800' },
  { bg: 'bg-orange-100', text: 'text-orange-800' },
  { bg: 'bg-indigo-100', text: 'text-indigo-800' },
]

export function getMemberColor(index = 0) {
  return AVATAR_PALETTES[index % AVATAR_PALETTES.length]
}

export function getMemberColorById(id = '') {
  const hash = id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  return AVATAR_PALETTES[hash % AVATAR_PALETTES.length]
}

// ── Task status ───────────────────────────────────────────
export const TASK_STATUS_CONFIG = {
  PLANNED:     { label: 'Planned',     className: 'status-planned',    next: 'STARTED' },
  STARTED:     { label: 'Started',     className: 'status-started',    next: 'IN_PROGRESS' },
  IN_PROGRESS: { label: 'In Progress', className: 'status-inprogress', next: 'COMPLETED' },
  COMPLETED:   { label: 'Completed',   className: 'status-completed',  next: null },
}

// ── format alias (used in some components) ────────────────
export const format = formatDate

// ── API error extractor ───────────────────────────────────
export function getApiError(error) {
  return (
    error?.response?.data?.error ||
    error?.response?.data?.message ||
    error?.message ||
    'Something went wrong'
  )
}
