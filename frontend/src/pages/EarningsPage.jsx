import { useState } from 'react'
import { TrendingUp, DollarSign, PiggyBank, Brush } from 'lucide-react'
import { format, startOfMonth } from 'date-fns'
import { useDeposits, useMemberDeposits, useUsers, useInvestments, useCreateDeposit, useChoreEarnings } from '@/hooks/useApi'
import { Card, SectionHeader, PageLoader, StatCard, Button, Modal, Select, Input, ProgressBar, Badge } from '@/components/ui'
import { cn, formatCurrency, getMemberColorById, initials, percentage } from '@/utils/helpers'
import { useAuthStore } from '@/context/authStore'
import { useForm } from 'react-hook-form'

const DEST_LABELS = {
  custodial:  { label: 'Custodial account',   icon: '📈', color: 'badge-blue' },
  college:    { label: 'College 529',          icon: '🎓', color: 'badge-green' },
  '401k':     { label: '401k retirement',      icon: '🏦', color: 'badge-purple' },
  ira:        { label: 'IRA',                  icon: '🏦', color: 'badge-purple' },
  hysa:       { label: 'High-yield savings',   icon: '💰', color: 'badge-teal' },
  stocks:     { label: 'Stock portfolio',      icon: '📊', color: 'badge-blue' },
  goal_jar:   { label: 'Goal savings jar',     icon: '🎯', color: 'badge-amber' },
  cash_jar:   { label: 'Cash allowance',       icon: '🏺', color: 'badge-gray' },
}

export default function EarningsPage() {
  const [addOpen, setAddOpen] = useState(false)
  const [activeMember, setActiveMember] = useState('all')
  const { user } = useAuthStore()
  const { data: users = [] } = useUsers()
  const { data: deposits = [], isLoading } = useDeposits()
  const { data: investments = [] } = useInvestments()
  const { data: choreEarnings } = useChoreEarnings()
  const createDeposit = useCreateDeposit()
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm()

  const totalDeposited = Array.isArray(deposits) ? deposits.reduce((s, d) => s + (d.amount || 0), 0) : 0
  const portfolioValue = investments.reduce((s, i) => s + (i.currentValue || 0), 0)
  const kidsDeposits   = Array.isArray(deposits) ? deposits.filter(d => {
    const u = users.find(u => u.id === d.userId)
    return u && ['CHILD','TEEN'].includes(u.memberType)
  }) : []
  const kidsTotal = kidsDeposits.reduce((s,d) => s + d.amount, 0)

  async function onSubmit(values) {
    await createDeposit.mutateAsync(values)
    reset(); setAddOpen(false)
  }

  if (isLoading) return <PageLoader />

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Earnings & savings"
        subtitle="Family deposits · Investments · Kid task earnings"
        action={<Button variant="primary" onClick={() => setAddOpen(true)}><DollarSign className="w-4 h-4" /> Record deposit</Button>}
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total deposited"   value={formatCurrency(totalDeposited)} sub="This month" icon={TrendingUp} iconClass="bg-green-50 text-green-600" />
        <StatCard label="Portfolio value"   value={formatCurrency(portfolioValue)} icon={PiggyBank} iconClass="bg-blue-50 text-blue-600" />
        <StatCard label="Kids earned"       value={formatCurrency(kidsTotal)} sub="From task completions" />
        <StatCard
          label="Chores earned"
          value={choreEarnings?.totalDollars > 0
            ? formatCurrency(choreEarnings.totalDollars)
            : `${choreEarnings?.totalPoints ?? 0} pts`}
          sub="Completed chores this month"
          icon={Brush}
          iconClass="bg-amber-50 text-amber-600"
        />
      </div>

      {/* Member filter */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        <button onClick={() => setActiveMember('all')} className={cn('badge cursor-pointer flex-shrink-0', activeMember==='all' ? 'bg-surface-800 text-white' : 'badge-gray')}>All members</button>
        {users.map(u => {
          const { bg, text } = getMemberColorById(u.id)
          return (
            <button key={u.id} onClick={() => setActiveMember(u.id)} className={cn('badge cursor-pointer flex-shrink-0', activeMember===u.id ? `${bg} ${text}` : 'badge-gray')}>
              {u.firstName}
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Deposit log */}
        <div className="lg:col-span-2 space-y-5">
          <Card className="p-5">
            <p className="font-semibold text-surface-800 text-sm mb-4">Deposit history</p>
            <div className="space-y-2">
              {(Array.isArray(deposits) ? deposits : []).filter(d => activeMember==='all' || d.userId===activeMember).slice(0,15).map((dep, i) => {
                const member = users.find(u => u.id === dep.userId)
                const { bg, text } = getMemberColorById(dep.userId)
                const dest = DEST_LABELS[dep.destination] || { label: dep.destination, icon: '💼', color: 'badge-gray' }
                return (
                  <div key={i} className="flex items-center gap-3 py-2.5 border-b border-surface-50 last:border-0">
                    <div className={cn('avatar-sm', bg, text)}>{member ? initials(`${member.firstName}`) : '?'}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-surface-800">{member?.firstName} → {dest.label}</p>
                      <p className="text-xs text-surface-400">{dep.source?.replace('_',' ')} · {dep.weekOf ? format(new Date(dep.weekOf),'MMM d') : 'This week'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={cn('badge text-2xs', dest.color)}>{dest.icon} {dep.destination}</span>
                      <span className="text-sm font-semibold text-green-600">+{formatCurrency(dep.amount)}</span>
                    </div>
                  </div>
                )
              })}
              {(!deposits || deposits.length === 0) && (
                <p className="text-center text-sm text-surface-400 py-8">No deposits recorded yet</p>
              )}
            </div>
          </Card>

          {/* Chores Earned Money */}
          <Card className="p-5">
            <div className="flex items-center justify-between mb-4">
              <p className="font-semibold text-surface-800 text-sm">🧹 Chores earned money — {new Date().toLocaleString('default', { month: 'long' })} {new Date().getFullYear()}</p>
              {choreEarnings?.totalDollars > 0 && (
                <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-full">
                  {formatCurrency(choreEarnings.totalDollars)} total
                </span>
              )}
              {choreEarnings?.totalDollars === 0 && choreEarnings?.totalPoints > 0 && (
                <span className="text-xs font-bold text-brand-600 bg-brand-50 px-2 py-1 rounded-full">
                  {choreEarnings.totalPoints} pts total
                </span>
              )}
            </div>
            {(!choreEarnings?.perMember || choreEarnings.perMember.length === 0) ? (
              <p className="text-sm text-surface-400 text-center py-6">No chore earnings this month yet.<br/><span className="text-xs text-surface-300">Mark chores done on the Chore Chart to see earnings here.</span></p>
            ) : (
              <div className="space-y-4">
                {choreEarnings.perMember.map((entry, i) => {
                  const { bg, text } = getMemberColorById(entry.user.id)
                  const totalPot = choreEarnings.totalDollars > 0 ? choreEarnings.totalDollars : choreEarnings.totalPoints
                  const memberScore = choreEarnings.totalDollars > 0 ? entry.dollars : entry.points
                  const pct = totalPot > 0 ? Math.max(Math.round((memberScore / totalPot) * 100), 4) : 4
                  const scoreLabel = choreEarnings.totalDollars > 0
                    ? formatCurrency(entry.dollars)
                    : `${entry.points} pts`
                  return (
                    <div key={entry.user.id} className="space-y-1.5">
                      <div className="flex items-center gap-3">
                        <div className={cn('w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0', bg, text)}>
                          {initials(`${entry.user.firstName} ${entry.user.lastName}`)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-surface-800 truncate">
                              {entry.user.firstName} {entry.user.lastName}
                            </span>
                            <span className="text-sm font-bold text-amber-600 ml-2 shrink-0">{scoreLabel}</span>
                          </div>
                          <p className="text-2xs text-surface-400">{entry.completed} chore{entry.completed !== 1 ? 's' : ''} completed</p>
                        </div>
                      </div>
                      <div className="ml-10 h-2 bg-surface-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 transition-all duration-700"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Investment accounts */}
        <div className="space-y-4">
          <Card className="p-5">
            <p className="font-semibold text-surface-800 text-sm mb-4">Investment accounts</p>
            <div className="space-y-3">
              {investments.slice(0,6).map(inv => {
                const pct = Math.round((inv.monthlyContribution / Math.max(inv.currentValue,1)) * 100 * 12)
                return (
                  <div key={inv.id} className="flex items-start gap-2.5">
                    <span className="text-lg">{DEST_LABELS[inv.type]?.icon || '💼'}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-surface-800 truncate">{inv.name}</p>
                      <p className="text-xs text-surface-400 truncate">{inv.type} · +{formatCurrency(inv.monthlyContribution)}/mo</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-semibold text-surface-900">{formatCurrency(inv.currentValue)}</p>
                      <p className="text-2xs text-green-600 font-medium">+{inv.ytdReturn?.toFixed(1)}% YTD</p>
                    </div>
                  </div>
                )
              })}
              {investments.length === 0 && <p className="text-sm text-surface-400 text-center py-4">No investment accounts</p>}
            </div>
          </Card>

          {/* Kids earning rules */}
          <Card className="p-5">
            <p className="font-semibold text-surface-800 text-sm mb-3">Kids auto-split rule</p>
            <div className="space-y-2">
              {[
                { label: 'Custodial ETF',   pct: 50, color: 'progress-blue' },
                { label: 'College 529',     pct: 30, color: 'progress-green' },
                { label: 'Savings goal',    pct: 10, color: 'progress-amber' },
                { label: 'Cash allowance',  pct: 10, color: 'progress-amber' },
              ].map(r => (
                <div key={r.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-surface-600">{r.label}</span>
                    <span className="font-medium">{r.pct}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className={cn(r.color)} style={{ width:`${r.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-2xs text-surface-400 mt-3">Auto-deposited every Sunday from completed task earnings</p>
          </Card>
        </div>
      </div>

      {/* Add deposit modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Record deposit" size="sm">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Select label="Family member" {...register('userId',{required:true})}>
            <option value="">Select member…</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.firstName}</option>)}
          </Select>
          <Input label="Amount ($)" type="number" step="0.01" min="0.01" placeholder="0.00" {...register('amount',{required:true})} />
          <Select label="Destination" {...register('destination',{required:true})}>
            {Object.entries(DEST_LABELS).map(([k,v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}
          </Select>
          <Select label="Source" {...register('source',{required:true})}>
            <option value="salary">Salary</option>
            <option value="task_earnings">Task earnings</option>
            <option value="chore_bonus">Chore bonus</option>
            <option value="freelance">Freelance</option>
            <option value="gift">Gift</option>
            <option value="manual">Manual transfer</option>
          </Select>
          <Input label="Notes (optional)" placeholder="Any notes…" {...register('notes')} />
          <div className="flex gap-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={isSubmitting}>Record</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
