// ── GoalsPage ─────────────────────────────────────────────
import { useState } from 'react'
import { Star, Plus, Trash2, TrendingUp } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useGoals, useCreateGoal, useDeleteGoal, useAddGoalFunds } from '@/hooks/useApi'
import { Card, Button, Input, Modal, SectionHeader, EmptyState, PageLoader, StatCard, ProgressBar, ConfirmDialog, Badge } from '@/components/ui'
import { formatCurrency, percentage, cn } from '@/utils/helpers'

export default function GoalsPage() {
  const [addOpen, setAddOpen] = useState(false)
  const [deleteId, setDeleteId] = useState(null)
  const [addFundsId, setAddFundsId] = useState(null)
  const [fundsAmount, setFundsAmount] = useState('')
  const { data: goals = [], isLoading } = useGoals()
  const createGoal = useCreateGoal()
  const deleteGoal = useDeleteGoal()
  const addFunds   = useAddGoalFunds()
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm()

  const total = goals.reduce((s,g) => s + g.savedAmount, 0)
  const target = goals.reduce((s,g) => s + g.targetAmount, 0)

  async function onSubmit(values) {
    await createGoal.mutateAsync({ ...values, savedAmount: 0 })
    reset(); setAddOpen(false)
  }

  if (isLoading) return <PageLoader />

  return (
    <div className="space-y-5">
      <SectionHeader title="Family goal board" subtitle="Dreams, plans, and savings progress"
        action={<Button variant="primary" onClick={() => setAddOpen(true)}><Plus className="w-4 h-4" /> Add goal</Button>} />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Active goals"   value={goals.length} icon={Star} iconClass="bg-amber-50 text-amber-500" />
        <StatCard label="Total saved"    value={formatCurrency(total)} />
        <StatCard label="Total target"   value={formatCurrency(target)} />
        <StatCard label="Completed"      value={goals.filter(g=>g.savedAmount>=g.targetAmount).length} sub="Goals reached! 🎉" />
      </div>
      {goals.length === 0 ? (
        <Card className="p-6"><EmptyState icon={Star} title="No goals yet" description="Add a family dream and track progress together." action={<Button variant="primary" onClick={() => setAddOpen(true)}>Add first goal</Button>} /></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map(goal => {
            const pct  = percentage(goal.savedAmount, goal.targetAmount)
            const done = pct >= 100
            return (
              <Card key={goal.id} className="p-5">
                <div className="flex items-start gap-3 mb-4">
                  <span className="text-3xl">{goal.icon || '⭐'}</span>
                  <div className="flex-1">
                    <p className="font-semibold text-surface-900">{goal.title}</p>
                    {goal.ownerId && <p className="text-xs text-surface-400 mt-0.5">Personal goal</p>}
                  </div>
                  <div className="flex gap-1">
                    {done && <Badge variant="green">Reached! 🎉</Badge>}
                    <button onClick={() => setDeleteId(goal.id)} className="w-7 h-7 rounded-lg flex items-center justify-center text-surface-300 hover:text-red-400 hover:bg-red-50 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-surface-600">{formatCurrency(goal.savedAmount)} saved</span>
                    <span className="font-semibold text-surface-900">{pct}%</span>
                  </div>
                  <ProgressBar value={goal.savedAmount} max={goal.targetAmount} variant={done ? 'green' : 'amber'} />
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-surface-400">Goal: {formatCurrency(goal.targetAmount)}</span>
                    {!done && (
                      <button onClick={() => setAddFundsId(goal.id)} className="text-xs text-brand-600 font-medium hover:text-brand-700">
                        + Add funds
                      </button>
                    )}
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="New family goal" size="sm">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Goal name" placeholder="Disney trip 2026" {...register('title',{required:true})} />
          <Input label="Target amount ($)" type="number" min="1" placeholder="5000" {...register('targetAmount',{required:true})} />
          <Input label="Icon emoji" placeholder="🏰" maxLength={2} {...register('icon')} />
          <div className="flex gap-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={isSubmitting}>Create</Button>
          </div>
        </form>
      </Modal>
      <Modal open={!!addFundsId} onClose={() => setAddFundsId(null)} title="Add funds" size="sm">
        <div className="space-y-4">
          <Input label="Amount ($)" type="number" min="0.01" step="0.01" value={fundsAmount} onChange={e => setFundsAmount(e.target.value)} placeholder="0.00" />
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setAddFundsId(null)}>Cancel</Button>
            <Button variant="primary" className="flex-1" onClick={() => addFunds.mutate({ id: addFundsId, amount: parseFloat(fundsAmount) }, { onSuccess: () => { setAddFundsId(null); setFundsAmount('') }})}>Add</Button>
          </div>
        </div>
      </Modal>
      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} title="Delete goal?" message="This goal and its progress will be removed." onConfirm={() => deleteGoal.mutate(deleteId, { onSuccess: () => setDeleteId(null) })} loading={deleteGoal.isPending} />
    </div>
  )
}
