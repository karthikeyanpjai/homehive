import { format } from 'date-fns'
import {
  CheckSquare, ShoppingCart, DollarSign, CalendarDays,
  TrendingUp, Users, AlertTriangle, Star, ArrowRight, Plus
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '@/context/authStore'
import { useTasks, useEvents, useGoals, useBills, useChores, useUsers } from '@/hooks/useApi'
import {
  Card, CardHeader, CardTitle, StatCard, Button, Badge,
  ProgressBar, Avatar, AvatarGroup, PageLoader, EmptyState, SectionHeader
} from '@/components/ui'
import {
  formatCurrency, formatDate, isToday, isDueSoon,
  TASK_STATUS_CONFIG, getMemberColorById, initials, percentage
} from '@/utils/helpers'

export default function DashboardPage() {
  const { user, family } = useAuthStore()
  const { data: tasks = [], isLoading: tasksLoading } = useTasks()
  const { data: events = [] } = useEvents()
  const { data: goals = [] } = useGoals()
  const { data: users = [] } = useUsers()
  const { data: chores = [] } = useChores()

  const today = new Date()
  const greeting = today.getHours() < 12 ? 'Good morning' : today.getHours() < 17 ? 'Good afternoon' : 'Good evening'

  const todayTasks   = tasks.filter(t => t.dueDate && isToday(t.dueDate))
  const completedToday = todayTasks.filter(t => t.status === 'COMPLETED')
  const upcomingEvents = events.filter(e => new Date(e.date) >= today).slice(0, 3)
  const topGoals = goals.slice(0, 3)
  const month   = format(today, 'yyyy-MM')

  if (tasksLoading) return <PageLoader />

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-serif text-3xl text-surface-900">
            {greeting}, <span className="text-gradient">{user?.firstName}</span> 🐝
          </h1>
          <p className="text-surface-500 text-sm mt-1">
            {format(today, 'EEEE, MMMM d')} · {family?.name}
          </p>
        </div>
        <Link to="/tasks">
          <Button variant="primary" size="md">
            <Plus className="w-4 h-4" /> New task
          </Button>
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Tasks today"
          value={todayTasks.length}
          sub={`${completedToday.length} completed`}
          icon={CheckSquare}
          iconClass="bg-blue-50 text-blue-500"
        />
        <StatCard
          label="Upcoming events"
          value={upcomingEvents.length}
          sub="Next 30 days"
          icon={CalendarDays}
          iconClass="bg-purple-50 text-purple-500"
        />
        <StatCard
          label="Active goals"
          value={goals.length}
          sub={`${goals.filter(g => g.savedAmount >= g.targetAmount).length} completed`}
          icon={Star}
          iconClass="bg-amber-50 text-amber-500"
        />
        <StatCard
          label="Family members"
          value={users.length}
          sub={`${users.filter(u => u.isOnline).length} online now`}
          icon={Users}
          iconClass="bg-green-50 text-green-500"
        />
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Per-member tasks */}
        <div className="lg:col-span-2 space-y-5">
          <Card className="p-5">
            <CardHeader className="mb-4">
              <CardTitle>Who's on duty today</CardTitle>
              <Link to="/tasks" className="text-xs text-brand-600 font-medium flex items-center gap-1 hover:gap-2 transition-all">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </CardHeader>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {users.slice(0, 4).map((member, idx) => {
                const memberTasks = todayTasks.filter(t => t.assigneeId === member.id)
                const done  = memberTasks.filter(t => t.status === 'COMPLETED').length
                const total = memberTasks.length
                const { bg, text } = getMemberColorById(member.id)
                return (
                  <div key={member.id} className="p-4 rounded-xl bg-surface-50 border border-surface-100">
                    <div className="flex items-center gap-2.5 mb-3">
                      <div className={`avatar-md ${bg} ${text}`}>{initials(`${member.firstName} ${member.lastName}`)}</div>
                      <div>
                        <p className="font-medium text-sm text-surface-800">{member.firstName}</p>
                        <p className="text-xs text-surface-400 capitalize">{member.memberType?.toLowerCase()}</p>
                      </div>
                      {total > 0 && (
                        <span className="ml-auto text-xs text-surface-500">{done}/{total}</span>
                      )}
                    </div>
                    {total === 0 ? (
                      <p className="text-xs text-surface-400 italic">No tasks today</p>
                    ) : (
                      <div className="space-y-1.5">
                        {memberTasks.slice(0, 3).map(t => (
                          <div key={t.id} className="flex items-center gap-2">
                            <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${t.status === 'COMPLETED' ? 'bg-green-500' : 'bg-brand-400'}`} />
                            <p className={`text-xs truncate ${t.status === 'COMPLETED' ? 'line-through text-surface-400' : 'text-surface-700'}`}>
                              {t.title}
                            </p>
                          </div>
                        ))}
                        {memberTasks.length > 3 && (
                          <p className="text-xs text-surface-400 pl-3.5">+{memberTasks.length - 3} more</p>
                        )}
                      </div>
                    )}
                    {total > 0 && <ProgressBar value={done} max={total} className="mt-3" />}
                  </div>
                )
              })}
            </div>
          </Card>

          {/* Upcoming events */}
          <Card className="p-5">
            <CardHeader className="mb-4">
              <CardTitle>Upcoming events</CardTitle>
              <Link to="/events" className="text-xs text-brand-600 font-medium flex items-center gap-1 hover:gap-2 transition-all">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </CardHeader>
            {upcomingEvents.length === 0 ? (
              <EmptyState icon={CalendarDays} title="No upcoming events" description="Plan your next gathering!" />
            ) : (
              <div className="space-y-3">
                {upcomingEvents.map(event => {
                  const d = new Date(event.date)
                  return (
                    <div key={event.id} className="flex items-center gap-4 p-3.5 rounded-xl bg-surface-50 border border-surface-100 hover:border-brand-200 transition-colors">
                      <div className="w-12 text-center bg-white rounded-xl p-2 border border-surface-100 flex-shrink-0">
                        <p className="text-2xs font-semibold text-surface-400 uppercase">{format(d, 'MMM')}</p>
                        <p className="text-lg font-bold text-surface-900 leading-none">{format(d, 'd')}</p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-surface-800 truncate">{event.title}</p>
                        <p className="text-xs text-surface-400 mt-0.5">{event.time} · {event.location?.split('·')[0].trim()}</p>
                      </div>
                      <Badge variant={event.type === 'POTLUCK' ? 'green' : event.type === 'BIRTHDAY' ? 'purple' : 'blue'}>
                        {event.type?.toLowerCase().replace('_', ' ')}
                      </Badge>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          {/* Goals */}
          <Card className="p-5">
            <CardHeader className="mb-4">
              <CardTitle>Family goals</CardTitle>
              <Link to="/goals" className="text-xs text-brand-600 font-medium flex items-center gap-1 hover:gap-2 transition-all">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </CardHeader>
            {topGoals.length === 0 ? (
              <EmptyState icon={Star} title="No goals yet" description="Add a family goal to get started." />
            ) : (
              <div className="space-y-4">
                {topGoals.map(goal => {
                  const pct = percentage(goal.savedAmount, goal.targetAmount)
                  return (
                    <div key={goal.id}>
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-lg">{goal.icon}</span>
                        <p className="font-medium text-sm text-surface-800 flex-1 truncate">{goal.title}</p>
                        <span className="text-xs font-semibold text-brand-600">{pct}%</span>
                      </div>
                      <ProgressBar value={goal.savedAmount} max={goal.targetAmount} variant={pct >= 100 ? 'green' : 'amber'} />
                      <p className="text-xs text-surface-400 mt-1">
                        {formatCurrency(goal.savedAmount)} of {formatCurrency(goal.targetAmount)}
                      </p>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>

          {/* Quick links */}
          <Card className="p-5">
            <CardTitle className="mb-4">Quick actions</CardTitle>
            <div className="grid grid-cols-3 gap-2">
              {[
                { to: '/tasks', icon: CheckSquare, label: 'Tasks', color: 'bg-blue-50 text-blue-600' },
                { to: '/grocery', icon: ShoppingCart, label: 'Grocery', color: 'bg-green-50 text-green-600' },
                { to: '/budget', icon: DollarSign, label: 'Budget', color: 'bg-amber-50 text-amber-600' },
                { to: '/events', icon: CalendarDays, label: 'Events', color: 'bg-purple-50 text-purple-600' },
                { to: '/earnings', icon: TrendingUp, label: 'Earnings', color: 'bg-rose-50 text-rose-600' },
                { to: '/chat', icon: Users, label: 'Chat', color: 'bg-teal-50 text-teal-600' },
              ].map(({ to, icon: Icon, label, color }) => (
                <Link
                  key={to}
                  to={to}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl hover:bg-surface-50 transition-colors text-center"
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${color}`}>
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <span className="text-2xs font-medium text-surface-600">{label}</span>
                </Link>
              ))}
            </div>
          </Card>

          {/* Chore leaders */}
          {chores.length > 0 && (
            <Card className="p-5">
              <CardHeader className="mb-4">
                <CardTitle>Chore board</CardTitle>
                <Link to="/chores" className="text-xs text-brand-600 font-medium">View</Link>
              </CardHeader>
              <div className="space-y-2">
                {chores.slice(0, 5).map(chore => {
                  const weekAssign = chore.assignments?.[0]
                  return (
                    <div key={chore.id} className="flex items-center gap-2.5 py-1.5">
                      <span className="text-base w-5">{chore.icon}</span>
                      <p className="flex-1 text-sm text-surface-700">{chore.name}</p>
                      {weekAssign && (
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${weekAssign.status === 'DONE' ? 'bg-green-100 text-green-700' : 'bg-surface-100 text-surface-500'}`}>
                          {weekAssign.user?.firstName}
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
