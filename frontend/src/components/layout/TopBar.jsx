import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Menu, Bell, Search, LogOut, User, Settings, ChevronDown } from 'lucide-react'
import { useAuthStore } from '@/context/authStore'
import { useNotifications } from '@/hooks/useApi'
import { cn, initials, getMemberColorById, formatRelative } from '@/utils/helpers'
import { authService } from '@/services/apiServices'
import toast from 'react-hot-toast'

export default function TopBar({ onMenuClick }) {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const { data: notifications = [] } = useNotifications()
  const unread = notifications.filter(n => !n.read).length
  const { bg, text } = getMemberColorById(user?.id || '')

  async function handleLogout() {
    try {
      await authService.logout()
    } catch {}
    logout()
    navigate('/login')
    toast.success('Logged out')
  }

  return (
    <header className="h-16 flex items-center justify-between px-4 md:px-6 bg-white border-b border-surface-100 flex-shrink-0">
      {/* Left */}
      <div className="flex items-center gap-3">
        <button
          className="lg:hidden w-8 h-8 rounded-lg flex items-center justify-center text-surface-500 hover:bg-surface-100"
          onClick={onMenuClick}
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="hidden sm:flex items-center gap-2 bg-surface-50 border border-surface-200 rounded-xl px-3 py-2 w-64">
          <Search className="w-3.5 h-3.5 text-surface-400 flex-shrink-0" />
          <input
            type="text"
            placeholder="Search…"
            className="bg-transparent text-sm text-surface-700 placeholder-surface-400 w-full focus:outline-none"
          />
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2">
        {/* Notifications */}
        <div className="relative">
          <button
            className="relative w-9 h-9 rounded-xl flex items-center justify-center text-surface-500 hover:bg-surface-100 transition-colors"
            onClick={() => { setNotifOpen(v => !v); setUserMenuOpen(false) }}
          >
            <Bell className="w-4.5 h-4.5" />
            {unread > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white" />
            )}
          </button>

          {notifOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
              <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-card-lg border border-surface-100 z-20 animate-fade-up overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-surface-100">
                  <h4 className="font-semibold text-sm text-surface-800">Notifications</h4>
                  {unread > 0 && (
                    <span className="badge badge-red">{unread} new</span>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="text-center text-sm text-surface-400 py-8">No notifications</p>
                  ) : (
                    notifications.slice(0, 8).map(n => (
                      <div key={n.id} className={cn('px-4 py-3 border-b border-surface-50 last:border-0 hover:bg-surface-50', !n.read && 'bg-brand-50/50')}>
                        <p className="text-sm font-medium text-surface-800 leading-snug">{n.title}</p>
                        <p className="text-xs text-surface-500 mt-0.5 leading-snug">{n.body}</p>
                        <p className="text-2xs text-surface-400 mt-1">{formatRelative(n.sentAt)}</p>
                      </div>
                    ))
                  )}
                </div>
                <Link
                  to="/notifications"
                  className="block text-center text-xs text-brand-600 font-medium py-3 hover:bg-brand-50 transition-colors"
                  onClick={() => setNotifOpen(false)}
                >
                  View all notifications
                </Link>
              </div>
            </>
          )}
        </div>

        {/* User menu */}
        <div className="relative">
          <button
            className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-surface-100 transition-colors"
            onClick={() => { setUserMenuOpen(v => !v); setNotifOpen(false) }}
          >
            <div className={cn('avatar-sm', bg, text)}>
              {initials(`${user?.firstName || ''} ${user?.lastName || ''}`)}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-surface-800 leading-none">{user?.firstName}</p>
              <p className="text-2xs text-surface-400 leading-none mt-0.5 capitalize">{user?.memberType?.toLowerCase()}</p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-surface-400 hidden sm:block" />
          </button>

          {userMenuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
              <div className="absolute right-0 top-full mt-2 w-44 bg-white rounded-xl shadow-card-lg border border-surface-100 z-20 overflow-hidden animate-fade-up">
                <Link
                  to="/profile"
                  className="flex items-center gap-2.5 px-3 py-2.5 text-sm text-surface-700 hover:bg-surface-50 transition-colors"
                  onClick={() => setUserMenuOpen(false)}
                >
                  <User className="w-4 h-4" /> Profile
                </Link>
                <div className="border-t border-surface-100" />
                <button
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-danger hover:bg-red-50 transition-colors"
                  onClick={handleLogout}
                >
                  <LogOut className="w-4 h-4" /> Log out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
