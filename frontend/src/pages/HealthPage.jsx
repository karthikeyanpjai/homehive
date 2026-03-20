// ── HealthPage ────────────────────────────────────────────
import { useState } from 'react'
import { Heart, Plus, Trash2, AlertTriangle, CheckCircle } from 'lucide-react'
import { useHealth, useCreateHealthLog, useUsers } from '@/hooks/useApi'
import { Card, SectionHeader, EmptyState, PageLoader, Button, Modal, Select, Textarea, Input, StatCard } from '@/components/ui'
import { cn, initials, getMemberColorById, formatDate } from '@/utils/helpers'
import { useForm } from 'react-hook-form'

const LOG_TYPES = ['allergy','vitamin','symptom','note','medication']
const TYPE_CONFIG = {
  allergy:    { icon: '⚠️', color: 'bg-red-100 text-red-800' },
  vitamin:    { icon: '💊', color: 'bg-green-100 text-green-800' },
  symptom:    { icon: '🌡️', color: 'bg-amber-100 text-amber-800' },
  note:       { icon: '📝', color: 'bg-blue-100 text-blue-800' },
  medication: { icon: '💉', color: 'bg-purple-100 text-purple-800' },
}

export default function HealthPage() {
  const [addOpen, setAddOpen] = useState(false)
  const { data: logs = [], isLoading } = useHealth()
  const { data: users = [] } = useUsers()
  const createLog = useCreateHealthLog()
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({ defaultValues: { type: 'note' } })

  async function onSubmit(values) {
    await createLog.mutateAsync(values)
    reset(); setAddOpen(false)
  }

  const byUser = users.reduce((acc, u) => {
    acc[u.id] = logs.filter(l => l.userId === u.id)
    return acc
  }, {})

  if (isLoading) return <PageLoader />

  return (
    <div className="space-y-5">
      <SectionHeader title="Health tracker" subtitle="Allergies · Vitamins · Wellness notes" action={<Button variant="primary" onClick={() => setAddOpen(true)}><Plus className="w-4 h-4" /> Log health note</Button>} />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total logs" value={logs.length} icon={Heart} iconClass="bg-red-50 text-red-500" />
        <StatCard label="Allergies" value={logs.filter(l=>l.type==='allergy').length} sub="Across family" />
        <StatCard label="Active symptoms" value={logs.filter(l=>l.type==='symptom').length} sub="Current notes" />
        <StatCard label="Vitamins tracked" value={logs.filter(l=>l.type==='vitamin').length} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {users.map(u => {
          const { bg, text } = getMemberColorById(u.id)
          const memberLogs = byUser[u.id] || []
          const allergies  = memberLogs.filter(l => l.type === 'allergy')
          const symptoms   = memberLogs.filter(l => l.type === 'symptom')
          return (
            <Card key={u.id} className="p-4">
              <div className="flex items-center gap-2.5 mb-3">
                <div className={cn('avatar-md', bg, text)}>{initials(`${u.firstName} ${u.lastName}`)}</div>
                <div>
                  <p className="font-semibold text-surface-900 text-sm">{u.firstName}</p>
                  <p className="text-xs text-surface-400 capitalize">{u.memberType?.toLowerCase()}</p>
                </div>
                <div className="ml-auto">
                  {symptoms.length > 0 ? <span className="badge badge-amber"><AlertTriangle className="w-3 h-3" /> {symptoms.length} symptoms</span> : <span className="badge badge-green"><CheckCircle className="w-3 h-3" /> Well</span>}
                </div>
              </div>
              {allergies.length > 0 && (
                <div className="mb-2">
                  <p className="text-2xs font-semibold text-surface-400 uppercase tracking-wide mb-1.5">Allergies</p>
                  <div className="flex flex-wrap gap-1.5">
                    {allergies.map(a => <span key={a.id} className="badge badge-red text-xs">{a.content}</span>)}
                  </div>
                </div>
              )}
              {memberLogs.filter(l=>l.type!=='allergy').slice(0,3).map(log => (
                <div key={log.id} className="flex items-start gap-2 py-1.5 border-t border-surface-100">
                  <span className="text-base">{TYPE_CONFIG[log.type]?.icon || '📋'}</span>
                  <p className="text-xs text-surface-600 flex-1 leading-snug">{log.content}</p>
                  <p className="text-2xs text-surface-400 flex-shrink-0">{formatDate(log.date, { month:'short',day:'numeric' })}</p>
                </div>
              ))}
              {memberLogs.length === 0 && <p className="text-xs text-surface-400 italic">No health logs</p>}
            </Card>
          )
        })}
      </div>
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Log health note" size="sm">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Select label="Family member" {...register('userId',{required:true})}>
            <option value="">Select member…</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.firstName}</option>)}
          </Select>
          <Select label="Type" {...register('type')}>
            {LOG_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </Select>
          <Textarea label="Details" placeholder="e.g. Jake has mild fever 99.2°F" {...register('content',{required:true})} />
          <div className="flex gap-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={isSubmitting}>Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
