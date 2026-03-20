// ── ChoresPage ──────────────────────────────────────────────────
import { useState } from 'react'
import { Brush, Check, Plus, Trash2, Crown, Trophy, UserCheck, ChevronLeft, CalendarDays } from 'lucide-react'
import {
  useChores, useMarkChoreDone, useUsers,
  useCreateChore, useDeleteChore, useChoreLeaderboard, useAssignChore,
} from '@/hooks/useApi'
import { Card, SectionHeader, PageLoader, EmptyState, StatCard, Modal, Input, Select, Button } from '@/components/ui'
import { cn, initials, getMemberColorById } from '@/utils/helpers'
import { useAuthStore } from '@/context/authStore'
import { useForm } from 'react-hook-form'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const CHORE_ICONS = ['🧹', '🍽️', '🧺', '🚿', '🛒', '🐕', '🌿', '🗑️', '🧼', '🪣', '🏠', '🚗', '📦', '💊', '🍳']
const MEDALS = ['🥇', '🥈', '🥉']

// Returns day-of-week index Mon=0…Sun=6 for a given Date
function dayIdx(dateVal) {
  const d = new Date(dateVal)
  const wd = d.getDay() // 0=Sun
  return wd === 0 ? 6 : wd - 1
}

// Today's day index (Mon=0…Sun=6)
function todayIdx() {
  const d = new Date().getDay()
  return d === 0 ? 6 : d - 1
}

export default function ChoresPage() {
  const { data: chores = [], isLoading } = useChores()
  const { data: users = [] } = useUsers()
  const { data: leaderboard = [] } = useChoreLeaderboard()
  const markDone = useMarkChoreDone()
  const createChore = useCreateChore()
  const deleteChore = useDeleteChore()
  const assignChore = useAssignChore()
  const { user: currentUser } = useAuthStore()

  const [addOpen, setAddOpen] = useState(false)
  const [assignOpen, setAssignOpen] = useState(false)
  const [rewardType, setRewardType] = useState('points')

  // Assign modal state
  const [assignStep, setAssignStep]           = useState(1)   // 1=pick member, 2=pick chores, 3=pick days
  const [assignUserId, setAssignUserId]       = useState('')
  const [assignChoreIds, setAssignChoreIds]   = useState([])
  const [assignDays, setAssignDays]           = useState([])
  const [assignLoading, setAssignLoading]     = useState(false)

  const isAdult = ['PARENT', 'GRANDPARENT', 'OTHER'].includes(currentUser?.memberType) ||
                  ['ADMIN', 'PARENT'].includes(currentUser?.role)

  function openAssign() {
    setAssignStep(1); setAssignUserId(''); setAssignChoreIds([]); setAssignDays([])
    setAssignOpen(true)
  }
  function toggleChoreId(id) {
    setAssignChoreIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }
  function toggleDay(i) {
    setAssignDays(prev => prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i])
  }
  async function submitAssign() {
    setAssignLoading(true)
    try {
      await assignChore.mutateAsync({ userId: assignUserId, choreIds: assignChoreIds, days: assignDays })
      setAssignOpen(false)
    } finally { setAssignLoading(false) }
  }

  const todayDayIdx = (() => { const d = new Date().getDay(); return d === 0 ? 6 : d - 1 })()

  // End-of-month winner logic: show winner banner after day 25
  const today = new Date()
  const isEndOfMonth = today.getDate() >= 25
  const winner = leaderboard[0] || null

  const { register, handleSubmit, reset, watch, formState: { isSubmitting } } = useForm({
    defaultValues: { icon: '🧹', name: '', recurrence: 'weekly', rewardType: 'points', rewardValue: 10 },
  })
  const watchedIcon = watch('icon')

  const done = chores.flatMap(c => c.assignments || []).filter(a => a.status === 'DONE').length
  const total = chores.flatMap(c => c.assignments || []).length
  const topScore = leaderboard[0]?.points || leaderboard[0]?.dollars || 0

  async function onSubmit(data) {
    const payload = {
      name: data.name,
      icon: data.icon,
      recurrence: data.recurrence,
      points: data.rewardType === 'points' ? parseInt(data.rewardValue, 10) : 0,
      earnAmount: data.rewardType === 'dollars' ? parseFloat(data.rewardValue) : 0,
    }
    await createChore.mutateAsync(payload)
    reset()
    setAddOpen(false)
  }

  if (isLoading) return <PageLoader />

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Chore chart"
        subtitle="Rotating weekly assignments · Click to mark done"
        action={
          <div className="flex gap-2">
            {isAdult && (
              <Button variant="secondary" onClick={openAssign}>
                <UserCheck className="w-4 h-4" /> Assign Chore
              </Button>
            )}
            <Button variant="primary" onClick={() => setAddOpen(true)}>
              <Plus className="w-4 h-4" /> Add Chore
            </Button>
          </div>
        }
      />

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Chores this week" value={total} />
        <StatCard label="Completed" value={done} sub={`${total > 0 ? Math.round(done / total * 100) : 0}%`} />
        <StatCard label="Pending" value={total - done} />
        <StatCard label="Chore types" value={chores.length} />
      </div>

      {/* Winner Banner (end of month) */}
      {isEndOfMonth && winner && (
        <Card className="p-5 bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200">
          <div className="flex items-center gap-4">
            <Trophy className="w-8 h-8 text-amber-500 shrink-0" />
            <div className="flex-1">
              <p className="font-bold text-surface-900 text-sm">🏆 This Month's Champion!</p>
              <p className="text-base font-extrabold text-amber-600 mt-0.5">
                {winner.user.firstName} {winner.user.lastName}
              </p>
              <p className="text-xs text-surface-500 mt-0.5">
                {winner.points > 0 ? `${winner.points} pts` : `$${winner.dollars.toFixed(2)}`} earned · {winner.completed} chores completed
              </p>
            </div>
            <Crown className="w-10 h-10 text-amber-400" />
          </div>
        </Card>
      )}

      {/* Chore Grid */}
      <Card className="p-5 overflow-x-auto">
        <div className="min-w-[700px]">
          {/* Header row */}
          <div className="grid gap-2 mb-3" style={{ gridTemplateColumns: '180px repeat(7, 1fr)' }}>
            <div className="text-xs font-semibold text-surface-500 uppercase">Chore / Reward</div>
            {DAYS.map((d, i) => (
              <div
                key={d}
                className={cn(
                  'text-center text-xs font-semibold uppercase tracking-wide',
                  i === todayDayIdx ? 'text-brand-600' : 'text-surface-400',
                )}
              >
                {d}
                {i === todayDayIdx && (
                  <span className="block w-1.5 h-1.5 rounded-full bg-brand-500 mx-auto mt-0.5" />
                )}
              </div>
            ))}
          </div>

          {chores.length === 0 ? (
            <EmptyState icon={Brush} title="No chores yet" description="Click 'Add Chore' to create your first chore type." />
          ) : (
            <div className="space-y-2">
              {chores.map(chore => {
                // Build a map: dayIndex → [assignment, ...]
                const byDay = {}
                for (const a of (chore.assignments || [])) {
                  const di = dayIdx(a.weekOf)
                  if (!byDay[di]) byDay[di] = []
                  byDay[di].push(a)
                }

                const rewardLabel = chore.earnAmount > 0
                  ? `$${chore.earnAmount}`
                  : `${chore.points || 0} pts`
                const rewardColor = chore.earnAmount > 0 ? 'bg-green-100 text-green-700' : 'bg-brand-100 text-brand-700'

                return (
                  <div key={chore.id} className="grid gap-2 items-center group" style={{ gridTemplateColumns: '180px repeat(7, 1fr)' }}>
                    {/* Chore name + reward + delete */}
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-base shrink-0">{chore.icon}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-surface-800 truncate">{chore.name}</p>
                        <span className={cn('text-2xs font-medium px-1.5 py-0.5 rounded-full', rewardColor)}>
                          {rewardLabel}
                        </span>
                      </div>
                      <button
                        onClick={() => deleteChore.mutate(chore.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-surface-300 hover:text-red-400 shrink-0"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Day cells */}
                    {DAYS.map((_, di) => {
                      const dayAssigns = byDay[di] || []

                      if (dayAssigns.length === 0) {
                        return (
                          <div
                            key={di}
                            className={cn(
                              'h-14 rounded-xl border-2 border-surface-100 bg-surface-50 flex items-center justify-center',
                              di === todayDayIdx && 'ring-1 ring-brand-200',
                            )}
                          >
                            <span className="text-surface-300 text-xs">—</span>
                          </div>
                        )
                      }

                      const allDone = dayAssigns.every(a => a.status === 'DONE')
                      const anyDone = dayAssigns.some(a => a.status === 'DONE')

                      return (
                        <div
                          key={di}
                          className={cn(
                            'h-16 rounded-xl border-2 flex flex-col items-center justify-center gap-0.5 transition-all px-1',
                            di === todayDayIdx ? 'ring-1 ring-brand-300' : '',
                            allDone ? 'bg-green-50 border-green-300' : anyDone ? 'bg-amber-50 border-amber-200' : 'border-surface-100 bg-surface-50',
                          )}
                        >
                          <div className="flex flex-wrap justify-center gap-0.5">
                            {dayAssigns.slice(0, 4).map(a => {
                              const isDone = a.status === 'DONE'
                              const { bg, text } = getMemberColorById(a.userId)
                              const name = `${a.user?.firstName || ''} ${a.user?.lastName || ''}`.trim()
                              return (
                                <button
                                  key={a.id}
                                  title={isDone ? `${name} ✓ done` : `${name} — click to mark done`}
                                  onClick={() => !isDone && markDone.mutate(a.id)}
                                  className={cn(
                                    'flex items-center justify-center rounded-full w-6 h-6 text-2xs font-bold transition-all hover:scale-110 relative',
                                    isDone ? 'bg-green-200 text-green-700 ring-1 ring-green-400' : `${bg} ${text}`,
                                    !isDone && 'cursor-pointer hover:opacity-80',
                                  )}
                                >
                                  {initials(name)}
                                  {isDone && (
                                    <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 rounded-full flex items-center justify-center">
                                      <Check className="w-1.5 h-1.5 text-white" strokeWidth={3} />
                                    </span>
                                  )}
                                </button>
                              )
                            })}
                            {dayAssigns.length > 4 && (
                              <span className="text-2xs text-surface-400 leading-6 font-medium">+{dayAssigns.length - 4}</span>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </Card>

      {/* Leaderboard */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <p className="font-semibold text-surface-800 text-sm">
            🏆 Leaderboard — {new Date().toLocaleString('default', { month: 'long' })} {new Date().getFullYear()}
          </p>
          {isEndOfMonth && <span className="text-xs font-medium text-amber-600 bg-amber-50 px-2 py-1 rounded-full">Month ending soon!</span>}
        </div>

        {leaderboard.length === 0 ? (
          <div className="text-center py-6">
            <p className="text-sm text-surface-400">No completed chores this month yet.</p>
            <p className="text-xs text-surface-300 mt-1">Mark chores done to see scores!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {leaderboard.map((entry, i) => {
              const { bg, text } = getMemberColorById(entry.user.id)
              const score = entry.points > 0 ? entry.points : entry.dollars
              const scoreLabel = entry.points > 0 ? `${entry.points} pts` : `$${entry.dollars.toFixed(2)}`
              const rawPct = topScore > 0 ? Math.round((score / topScore) * 100) : 0
              const pct = Math.max(rawPct, 4) // min bar width for visibility

              return (
                <div key={entry.user.id} className="space-y-1.5">
                  <div className="flex items-center gap-3">
                    <span className="text-lg w-7 shrink-0">
                      {i < 3 ? MEDALS[i] : <span className="text-sm text-surface-400 font-semibold">{i + 1}</span>}
                    </span>
                    <div className={cn('w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0', bg, text)}>
                      {initials(`${entry.user.firstName} ${entry.user.lastName}`)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-surface-800 truncate">
                          {entry.user.firstName} {entry.user.lastName}
                          {i === 0 && isEndOfMonth && <Crown className="inline w-3.5 h-3.5 text-amber-500 ml-1" />}
                        </span>
                        <span className={cn('text-sm font-bold ml-2 shrink-0', i === 0 ? 'text-amber-600' : 'text-brand-600')}>
                          {scoreLabel}
                        </span>
                      </div>
                      <p className="text-2xs text-surface-400">{entry.completed} chore{entry.completed !== 1 ? 's' : ''} completed</p>
                    </div>
                  </div>
                  {/* Progress bar */}
                  <div className="ml-10 h-2 bg-surface-100 rounded-full overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-700',
                        i === 0 ? 'bg-gradient-to-r from-amber-400 to-yellow-500'
                          : i === 1 ? 'bg-gradient-to-r from-surface-300 to-surface-400'
                          : i === 2 ? 'bg-gradient-to-r from-amber-700 to-amber-800'
                          : 'bg-brand-400',
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>

      {/* Add Chore Modal */}
      <Modal open={addOpen} onClose={() => { setAddOpen(false); reset() }} title="Add new chore" size="md">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Icon picker */}
          <div>
            <label className="block text-xs font-semibold text-surface-600 mb-2">Icon</label>
            <div className="flex flex-wrap gap-2">
              {CHORE_ICONS.map(ic => (
                <label key={ic} className="cursor-pointer">
                  <input type="radio" value={ic} {...register('icon')} className="sr-only" />
                  <span className={cn(
                    'flex items-center justify-center w-9 h-9 rounded-xl border-2 text-lg transition-all select-none',
                    watchedIcon === ic ? 'border-brand-500 bg-brand-50 scale-110' : 'border-surface-200 hover:border-surface-300',
                  )}>
                    {ic}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <Input
            label="Chore name"
            placeholder="e.g. Vacuum living room"
            {...register('name', { required: true })}
          />

          <div className="grid grid-cols-2 gap-3">
            <Select label="Recurrence" {...register('recurrence')}>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="biweekly">Bi-weekly</option>
            </Select>
            <Select label="Reward type" {...register('rewardType')} onChange={e => setRewardType(e.target.value)}>
              <option value="points">Points</option>
              <option value="dollars">Dollars ($)</option>
            </Select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-600 mb-1">
              {rewardType === 'dollars' ? 'Dollar amount ($1–$20)' : 'Points (1–20)'}
            </label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="1"
                max="20"
                step={rewardType === 'dollars' ? '0.5' : '1'}
                {...register('rewardValue')}
                className="flex-1 accent-brand-500"
              />
              <span className="text-sm font-bold text-brand-600 w-16 text-right">
                {rewardType === 'dollars' ? `$${watch('rewardValue')}` : `${watch('rewardValue')} pts`}
              </span>
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => { setAddOpen(false); reset() }}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" className="flex-1" loading={isSubmitting}>
              Add Chore
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Assign Chore Modal ───────────────────────────── */}
      <Modal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        title={
          <div className="flex items-center gap-2">
            {assignStep > 1 && (
              <button onClick={() => setAssignStep(s => s - 1)} className="p-1 rounded-lg hover:bg-surface-100 transition-colors">
                <ChevronLeft className="w-4 h-4 text-surface-500" />
              </button>
            )}
            <span>
              {assignStep === 1 && '① Select family member'}
              {assignStep === 2 && '② Choose chores to assign'}
              {assignStep === 3 && '③ Pick days of the week'}
            </span>
          </div>
        }
        size="md"
      >
        {/* Step progress dots */}
        <div className="flex gap-1.5 mb-5">
          {[1, 2, 3].map(s => (
            <div key={s} className={cn('h-1.5 rounded-full flex-1 transition-all', s <= assignStep ? 'bg-brand-500' : 'bg-surface-200')} />
          ))}
        </div>

        {/* STEP 1 — Pick member */}
        {assignStep === 1 && (
          <div className="space-y-2">
            {users.length === 0 && (
              <p className="text-sm text-surface-400 text-center py-6">No family members found.</p>
            )}
            {users.map(u => {
              const { bg, text } = getMemberColorById(u.id)
              const isSelected = assignUserId === u.id
              return (
                <button
                  key={u.id}
                  onClick={() => setAssignUserId(u.id)}
                  className={cn(
                    'w-full flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left',
                    isSelected ? 'border-brand-500 bg-brand-50' : 'border-surface-100 hover:border-surface-300 bg-white',
                  )}
                >
                  <div className={cn('w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0', bg, text)}>
                    {initials(`${u.firstName} ${u.lastName}`)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-surface-800">{u.firstName} {u.lastName}</p>
                    <p className="text-xs text-surface-400 capitalize">{u.memberType?.toLowerCase()}</p>
                  </div>
                  {isSelected && <Check className="w-5 h-5 text-brand-500 shrink-0" />}
                </button>
              )
            })}
            <div className="pt-2">
              <Button
                variant="primary"
                className="w-full"
                disabled={!assignUserId}
                onClick={() => setAssignStep(2)}
              >
                Next → Choose chores
              </Button>
            </div>
          </div>
        )}

        {/* STEP 2 — Pick chores */}
        {assignStep === 2 && (
          <div className="space-y-2">
            <p className="text-xs text-surface-400 mb-1">Select one or more chores to assign</p>
            <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
              {chores.length === 0 && (
                <p className="text-sm text-surface-400 text-center py-6">No chores created yet. Add a chore first.</p>
              )}
              {chores.map(c => {
                const isSelected = assignChoreIds.includes(c.id)
                const rewardLabel = c.earnAmount > 0 ? `$${c.earnAmount}` : `${c.points || 0} pts`
                const rewardColor = c.earnAmount > 0 ? 'bg-green-100 text-green-700' : 'bg-brand-100 text-brand-700'
                return (
                  <button
                    key={c.id}
                    onClick={() => toggleChoreId(c.id)}
                    className={cn(
                      'w-full flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left',
                      isSelected ? 'border-brand-500 bg-brand-50' : 'border-surface-100 hover:border-surface-300 bg-white',
                    )}
                  >
                    <span className="text-xl shrink-0">{c.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-surface-800 truncate">{c.name}</p>
                      <span className={cn('text-2xs font-medium px-1.5 py-0.5 rounded-full', rewardColor)}>{rewardLabel}</span>
                    </div>
                    <div className={cn('w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all', isSelected ? 'bg-brand-500 border-brand-500' : 'border-surface-300')}>
                      {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                    </div>
                  </button>
                )
              })}
            </div>
            <div className="pt-2">
              <Button
                variant="primary"
                className="w-full"
                disabled={assignChoreIds.length === 0}
                onClick={() => setAssignStep(3)}
              >
                Next → Pick days ({assignChoreIds.length} chore{assignChoreIds.length !== 1 ? 's' : ''} selected)
              </Button>
            </div>
          </div>
        )}

        {/* STEP 3 — Pick days */}
        {assignStep === 3 && (
          <div className="space-y-5">
            <div>
              <p className="text-xs text-surface-400 mb-3 flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5" /> Select which days to assign this week
              </p>
              <div className="grid grid-cols-7 gap-1.5">
                {DAYS.map((d, i) => {
                  const isToday = i === todayDayIdx
                  const isSelected = assignDays.includes(i)
                  return (
                    <button
                      key={d}
                      onClick={() => toggleDay(i)}
                      className={cn(
                        'flex flex-col items-center gap-1 py-3 rounded-xl border-2 transition-all text-xs font-semibold',
                        isSelected
                          ? 'bg-brand-500 border-brand-500 text-white'
                          : isToday
                          ? 'border-brand-200 bg-brand-50 text-brand-600'
                          : 'border-surface-100 bg-white text-surface-500 hover:border-surface-300',
                      )}
                    >
                      {d}
                      {isToday && <span className={cn('w-1.5 h-1.5 rounded-full', isSelected ? 'bg-white' : 'bg-brand-500')} />}
                    </button>
                  )
                })}
              </div>
              <div className="flex gap-2 mt-2">
                <button onClick={() => setAssignDays([0,1,2,3,4])} className="text-xs text-brand-600 hover:underline">Weekdays</button>
                <span className="text-surface-300">·</span>
                <button onClick={() => setAssignDays([5,6])} className="text-xs text-brand-600 hover:underline">Weekend</button>
                <span className="text-surface-300">·</span>
                <button onClick={() => setAssignDays([0,1,2,3,4,5,6])} className="text-xs text-brand-600 hover:underline">All week</button>
                <span className="text-surface-300">·</span>
                <button onClick={() => setAssignDays([])} className="text-xs text-surface-400 hover:underline">Clear</button>
              </div>
            </div>

            {/* Summary */}
            {assignDays.length > 0 && (
              <div className="bg-surface-50 rounded-xl p-3 space-y-1 text-xs text-surface-600">
                <p className="font-semibold text-surface-800">Assignment summary</p>
                <p>👤 <strong>{users.find(u => u.id === assignUserId)?.firstName}</strong> will be assigned:</p>
                <p>📋 {assignChoreIds.length} chore{assignChoreIds.length !== 1 ? 's' : ''} on {assignDays.map(d => DAYS[d]).join(', ')}</p>
                <p className="text-surface-400">= {assignChoreIds.length * assignDays.length} slot{assignChoreIds.length * assignDays.length !== 1 ? 's' : ''} total</p>
              </div>
            )}

            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setAssignOpen(false)}>Cancel</Button>
              <Button
                variant="primary"
                className="flex-1"
                disabled={assignDays.length === 0}
                loading={assignLoading}
                onClick={submitAssign}
              >
                Assign {assignChoreIds.length * assignDays.length} slot{assignChoreIds.length * assignDays.length !== 1 ? 's' : ''}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
