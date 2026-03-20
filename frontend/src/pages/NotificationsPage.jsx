// ── NotificationsPage ──────────────────────────────────────
import { Bell, Check, CheckCheck } from 'lucide-react'
import { useNotifications, useMarkNotifRead, useMarkAllNotifsRead } from '@/hooks/useApi'
import { Card, SectionHeader, EmptyState, PageLoader, Button, Badge } from '@/components/ui'
import { cn, formatRelative } from '@/utils/helpers'

const TYPE_ICON = { event:'🎉', task:'✅', budget:'💰', grocery:'🛒', birthday:'🎂', chat:'💬', vacation:'🏖️', photo:'📸' }

export default function NotificationsPage() {
  const { data: notifications = [], isLoading } = useNotifications()
  const markRead    = useMarkNotifRead()
  const markAllRead = useMarkAllNotifsRead()
  const unread      = notifications.filter(n => !n.read).length

  if (isLoading) return <PageLoader />

  return (
    <div className="space-y-5 max-w-2xl">
      <SectionHeader
        title="Notifications"
        subtitle={unread > 0 ? `${unread} unread` : 'All caught up!'}
        action={unread > 0 && (
          <Button variant="secondary" size="sm" onClick={() => markAllRead.mutate()}>
            <CheckCheck className="w-3.5 h-3.5" /> Mark all read
          </Button>
        )}
      />

      {notifications.length === 0 ? (
        <Card className="p-6">
          <EmptyState icon={Bell} title="No notifications" description="You're all caught up! Notifications will appear here." />
        </Card>
      ) : (
        <div className="space-y-2">
          {notifications.map(n => (
            <Card
              key={n.id}
              className={cn('p-4 flex items-start gap-3 cursor-pointer hover:shadow-card-md transition-all', !n.read && 'border-brand-200 bg-brand-50/30')}
              onClick={() => !n.read && markRead.mutate(n.id)}
            >
              <div className="w-9 h-9 rounded-xl bg-white border border-surface-100 flex items-center justify-center text-base flex-shrink-0 shadow-sm">
                {TYPE_ICON[n.type] || '🔔'}
              </div>
              <div className="flex-1 min-w-0">
                <p className={cn('text-sm leading-snug', !n.read ? 'font-semibold text-surface-900' : 'font-medium text-surface-700')}>{n.title}</p>
                <p className="text-xs text-surface-500 mt-0.5 leading-snug">{n.body}</p>
                <p className="text-2xs text-surface-400 mt-1">{formatRelative(n.sentAt)}</p>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <Badge variant={n.channel === 'PUSH' ? 'blue' : n.channel === 'EMAIL' ? 'green' : n.channel === 'SMS' ? 'amber' : 'gray'}>
                  {n.channel?.toLowerCase()}
                </Badge>
                {!n.read && (
                  <div className="w-2 h-2 rounded-full bg-brand-500" />
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
