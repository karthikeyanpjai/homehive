import { forwardRef } from 'react'
import { cn } from '@/utils/helpers'
import { X, Loader2, AlertCircle } from 'lucide-react'

// ── Button ────────────────────────────────────────────────
export const Button = forwardRef(({
  children, variant = 'primary', size = 'md',
  loading = false, className, ...props
}, ref) => {
  const variants = {
    primary:   'btn-primary',
    secondary: 'btn-secondary',
    ghost:     'btn-ghost',
    danger:    'btn-danger',
    brand:     'btn bg-gradient-brand text-white hover:opacity-90 shadow-sm active:scale-95',
  }
  const sizes = { sm: 'btn-sm', md: 'btn-md', lg: 'btn-lg', xl: 'btn-xl' }

  return (
    <button
      ref={ref}
      className={cn('btn', variants[variant], sizes[size], className)}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  )
})
Button.displayName = 'Button'

// ── Input ─────────────────────────────────────────────────
export const Input = forwardRef(({
  label, error, hint, className, wrapperClass, icon: Icon, ...props
}, ref) => (
  <div className={cn('space-y-1', wrapperClass)}>
    {label && <label className="label">{label}</label>}
    <div className="relative">
      {Icon && (
        <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400 pointer-events-none" />
      )}
      <input
        ref={ref}
        className={cn('input', Icon && 'pl-9', error && 'border-danger focus:border-danger focus:ring-danger/20', className)}
        {...props}
      />
    </div>
    {error && (
      <p className="error-msg">
        <AlertCircle className="w-3 h-3" /> {error}
      </p>
    )}
    {hint && !error && <p className="text-xs text-surface-400">{hint}</p>}
  </div>
))
Input.displayName = 'Input'

// ── Select ────────────────────────────────────────────────
export const Select = forwardRef(({ label, error, className, children, wrapperClass, ...props }, ref) => (
  <div className={cn('space-y-1', wrapperClass)}>
    {label && <label className="label">{label}</label>}
    <select
      ref={ref}
      className={cn('input appearance-none cursor-pointer', error && 'border-danger', className)}
      {...props}
    >
      {children}
    </select>
    {error && <p className="error-msg"><AlertCircle className="w-3 h-3" /> {error}</p>}
  </div>
))
Select.displayName = 'Select'

// ── Textarea ──────────────────────────────────────────────
export const Textarea = forwardRef(({ label, error, className, wrapperClass, ...props }, ref) => (
  <div className={cn('space-y-1', wrapperClass)}>
    {label && <label className="label">{label}</label>}
    <textarea
      ref={ref}
      className={cn('input resize-none', error && 'border-danger', className)}
      rows={3}
      {...props}
    />
    {error && <p className="error-msg"><AlertCircle className="w-3 h-3" /> {error}</p>}
  </div>
))
Textarea.displayName = 'Textarea'

// ── Card ──────────────────────────────────────────────────
export function Card({ children, className, onClick, hover = false, ...props }) {
  return (
    <div
      className={cn(hover ? 'card-hover' : 'card', className)}
      onClick={onClick}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({ children, className }) {
  return <div className={cn('flex items-center justify-between mb-4', className)}>{children}</div>
}

export function CardTitle({ children, className }) {
  return <h3 className={cn('font-semibold text-surface-800 text-sm', className)}>{children}</h3>
}

// ── Badge ─────────────────────────────────────────────────
export function Badge({ children, variant = 'gray', className }) {
  const variants = {
    gray: 'badge-gray', amber: 'badge-amber', green: 'badge-green',
    red: 'badge-red', blue: 'badge-blue', purple: 'badge-purple', teal: 'badge-teal',
  }
  return <span className={cn(variants[variant], className)}>{children}</span>
}

// ── Avatar ────────────────────────────────────────────────
export function Avatar({ name = '', src, size = 'md', colorClass, className }) {
  const sizes = { sm: 'avatar-sm', md: 'avatar-md', lg: 'avatar-lg', xl: 'avatar-xl' }
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  if (src) {
    const imgSizes = { sm: 'w-7 h-7', md: 'w-9 h-9', lg: 'w-11 h-11', xl: 'w-14 h-14' }
    return (
      <img
        src={src}
        alt={name}
        className={cn('rounded-full object-cover', imgSizes[size], className)}
      />
    )
  }
  return (
    <div className={cn(sizes[size], colorClass || 'bg-brand-100 text-brand-800', className)}>
      {initials}
    </div>
  )
}

// ── AvatarGroup ───────────────────────────────────────────
export function AvatarGroup({ users = [], max = 4 }) {
  const shown = users.slice(0, max)
  const extra = users.length - max

  return (
    <div className="flex -space-x-2">
      {shown.map((u, i) => (
        <Avatar
          key={u.id || i}
          name={`${u.firstName} ${u.lastName}`}
          src={u.avatarUrl}
          size="sm"
          className="ring-2 ring-white"
        />
      ))}
      {extra > 0 && (
        <div className="avatar-sm bg-surface-200 text-surface-600 text-xs ring-2 ring-white">
          +{extra}
        </div>
      )}
    </div>
  )
}

// ── Spinner ───────────────────────────────────────────────
export function Spinner({ size = 'md', className }) {
  const sizes = { sm: 'w-4 h-4', md: 'w-6 h-6', lg: 'w-8 h-8', xl: 'w-10 h-10' }
  return (
    <Loader2 className={cn('animate-spin text-brand-500', sizes[size], className)} />
  )
}

export function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="flex flex-col items-center gap-3">
        <Spinner size="lg" />
        <p className="text-sm text-surface-400">Loading…</p>
      </div>
    </div>
  )
}

// ── Modal ─────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, size = 'md', className }) {
  if (!open) return null

  const sizes = {
    sm:  'max-w-sm',
    md:  'max-w-md',
    lg:  'max-w-lg',
    xl:  'max-w-xl',
    '2xl': 'max-w-2xl',
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-surface-900/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        className={cn(
          'relative bg-white rounded-2xl shadow-card-lg w-full max-h-[90vh] overflow-y-auto animate-scale-in',
          sizes[size],
          className
        )}
      >
        {title && (
          <div className="flex items-center justify-between p-5 border-b border-surface-100">
            <h3 className="font-semibold text-surface-900">{title}</h3>
            <button
              onClick={onClose}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-surface-400 hover:bg-surface-100 hover:text-surface-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

// ── EmptyState ────────────────────────────────────────────
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="empty-state">
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-brand-50 flex items-center justify-center mb-4">
          <Icon className="w-7 h-7 text-brand-400" />
        </div>
      )}
      <h3 className="font-semibold text-surface-700 mb-1">{title}</h3>
      {description && <p className="text-sm text-surface-400 max-w-xs mb-4">{description}</p>}
      {action}
    </div>
  )
}

// ── Progress ──────────────────────────────────────────────
export function ProgressBar({ value, max = 100, variant = 'amber', className }) {
  const pct = Math.min(100, Math.round((value / max) * 100))
  const fill = { amber: 'progress-amber', green: 'progress-green', red: 'progress-red', blue: 'progress-blue' }
  return (
    <div className={cn('progress-bar', className)}>
      <div className={cn(fill[variant], 'transition-all duration-700')} style={{ width: `${pct}%` }} />
    </div>
  )
}

// ── Toggle ────────────────────────────────────────────────
export function Toggle({ checked, onChange, label }) {
  return (
    <label className="flex items-center gap-2.5 cursor-pointer select-none">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn('toggle', checked ? 'bg-brand-500' : 'bg-surface-200')}
      >
        <span className={cn('toggle-thumb', checked ? 'translate-x-4' : 'translate-x-0')} />
      </button>
      {label && <span className="text-sm text-surface-700">{label}</span>}
    </label>
  )
}

// ── StatCard ──────────────────────────────────────────────
export function StatCard({ label, value, sub, icon: Icon, trend, iconClass, className }) {
  return (
    <Card className={cn('p-4', className)}>
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="metric-label">{label}</p>
          <p className="metric-value">{value}</p>
          {sub && <p className="text-xs text-surface-400 mt-0.5">{sub}</p>}
          {trend && (
            <p className={cn('text-xs mt-0.5 font-medium', trend.up ? 'text-success' : 'text-danger')}>
              {trend.up ? '▲' : '▼'} {trend.label}
            </p>
          )}
        </div>
        {Icon && (
          <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0', iconClass || 'bg-brand-50')}>
            <Icon className={cn('w-4.5 h-4.5', iconClass ? 'text-current' : 'text-brand-500')} />
          </div>
        )}
      </div>
    </Card>
  )
}

// ── Skeleton ──────────────────────────────────────────────
export function SkeletonCard({ lines = 3 }) {
  return (
    <Card className="p-4 space-y-3">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className={cn('skeleton h-4 rounded', i === 0 ? 'w-3/4' : i === lines - 1 ? 'w-1/2' : 'w-full')} />
      ))}
    </Card>
  )
}

// ── Confirm Dialog ────────────────────────────────────────
export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Delete', loading }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <p className="text-sm text-surface-600 mb-5">{message}</p>
      <div className="flex gap-2 justify-end">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="danger" onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
      </div>
    </Modal>
  )
}

// ── Section header ────────────────────────────────────────
export function SectionHeader({ title, subtitle, action, className }) {
  return (
    <div className={cn('flex items-start justify-between mb-5', className)}>
      <div>
        <h2 className="page-title">{title}</h2>
        {subtitle && <p className="text-sm text-surface-500 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  )
}
