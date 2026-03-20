import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, CheckSquare, ShoppingCart, DollarSign, CalendarDays,
  MessageCircle, Image, Heart, Lock, BookUser, Brush, UtensilsCrossed,
  Star, Bell, TrendingUp, X, Home
} from 'lucide-react'
import { cn, getMemberColorById, initials } from '@/utils/helpers'
import { useAuthStore } from '@/context/authStore'
import { useUsers } from '@/hooks/useApi'

const NAV_SECTIONS = [
  {
    label: 'Home',
    items: [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    ],
  },
  {
    label: 'Daily life',
    items: [
      { to: '/tasks',   icon: CheckSquare,    label: 'Tasks' },
      { to: '/chores',  icon: Brush,          label: 'Chore chart' },
      { to: '/meals',   icon: UtensilsCrossed,label: 'Meal planner' },
      { to: '/grocery', icon: ShoppingCart,   label: 'Grocery' },
    ],
  },
  {
    label: 'Finance',
    items: [
      { to: '/budget',   icon: DollarSign,  label: 'Budget' },
      { to: '/earnings', icon: TrendingUp,  label: 'Earnings' },
      { to: '/goals',    icon: Star,        label: 'Goals' },
    ],
  },
  {
    label: 'Family',
    items: [
      { to: '/events',   icon: CalendarDays, label: 'Events' },
      { to: '/chat',     icon: MessageCircle,label: 'Chat' },
      { to: '/gallery',  icon: Image,        label: 'Gallery' },
    ],
  },
  {
    label: 'More',
    items: [
      { to: '/health',        icon: Heart,    label: 'Health' },
      { to: '/vault',         icon: Lock,     label: 'Vault' },
      { to: '/contacts',      icon: BookUser, label: 'Directory' },
      { to: '/notifications', icon: Bell,     label: 'Notifications' },
    ],
  },
]

export default function Sidebar({ open, onClose }) {
  const { family } = useAuthStore()
  const { data: users = [] } = useUsers()

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-30 flex flex-col w-60 bg-white border-r border-surface-100 transition-transform duration-300 lg:translate-x-0 lg:static lg:z-auto',
        open ? 'translate-x-0' : '-translate-x-full'
      )}
    >
      {/* Logo */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-surface-100 flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-brand flex items-center justify-center shadow-sm">
            <Home className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="font-serif text-base text-surface-900 leading-none">HomeHive</p>
            <p className="text-2xs text-surface-400 leading-none mt-0.5">{family?.name || 'Family'}</p>
          </div>
        </div>
        <button
          className="lg:hidden w-7 h-7 rounded-lg flex items-center justify-center text-surface-400 hover:bg-surface-100"
          onClick={onClose}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 no-scrollbar">
        {NAV_SECTIONS.map((section) => (
          <div key={section.label} className="mb-4">
            <p className="section-title px-3 mb-1">{section.label}</p>
            <ul className="space-y-0.5">
              {section.items.map(({ to, icon: Icon, label }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn('nav-link', isActive && 'nav-link-active')
                    }
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Family members */}
      {users.length > 0 && (
        <div className="px-3 py-3 border-t border-surface-100 flex-shrink-0">
          <p className="section-title mb-2.5">Members</p>
          <div className="flex flex-wrap gap-1.5">
            {users.map((u, i) => {
              const { bg, text } = getMemberColorById(u.id)
              return (
                <div
                  key={u.id}
                  title={`${u.firstName} ${u.lastName}`}
                  className={cn(
                    'w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium cursor-default ring-2 ring-white',
                    bg, text,
                    u.isOnline && 'ring-2 ring-green-400'
                  )}
                >
                  {initials(`${u.firstName} ${u.lastName}`)}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </aside>
  )
}
