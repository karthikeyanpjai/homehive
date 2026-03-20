import { useState } from 'react'
import { format } from 'date-fns'
import { DollarSign, TrendingUp, AlertCircle, Plus, Check } from 'lucide-react'
import { useBills, useBudgetOverview, useCreateBill, useMarkBillPaid } from '@/hooks/useApi'
import {
  Card, CardHeader, CardTitle, Button, Badge, StatCard, Modal,
  Input, Select, SectionHeader, PageLoader, ProgressBar
} from '@/components/ui'
import { cn, formatCurrency, percentage } from '@/utils/helpers'
import { useForm } from 'react-hook-form'

const TABS = ['Overview', 'Bills & expenses', 'Loans']
const CATEGORIES = ['Housing', 'Education', 'Utilities', 'Insurance', 'Debt', 'Investments', 'Food', 'Other']
const CAT_COLORS = {
  Housing: 'badge-purple', Education: 'badge-teal', Utilities: 'badge-blue',
  Insurance: 'badge-amber', Debt: 'badge-red', Investments: 'badge-green',
  Food: 'badge-amber', Other: 'badge-gray',
}
const STATUS_CLASS = { PAID: 'status-paid', DUE_SOON: 'status-duesoon', OVERDUE: 'status-overdue', PLANNED: 'status-planned' }

export default function BudgetPage() {
  const [tab, setTab] = useState('Overview')
  const [addOpen, setAddOpen] = useState(false)
  const month = format(new Date(), 'yyyy-MM')

  const { data: overview = {}, isLoading } = useBudgetOverview(month)
  const { data: bills = [] } = useBills(month)
  const createBill = useCreateBill()
  const markPaid   = useMarkBillPaid()

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    defaultValues: { type: 'BILL', status: 'PLANNED' },
  })

  const { summary = {} } = overview
  const totalIncome = summary.totalIncome || 8500
  const totalBills  = summary.totalBills  || 0
  const savings     = totalIncome - totalBills
  const savingsPct  = percentage(savings, totalIncome)

  async function onSubmit(data) {
    await createBill.mutateAsync({ ...data, month })
    reset()
    setAddOpen(false)
  }

  if (isLoading) return <PageLoader />

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Budget & finance"
        subtitle={format(new Date(), 'MMMM yyyy')}
        action={
          <Button variant="primary" onClick={() => setAddOpen(true)}>
            <Plus className="w-4 h-4" /> Add bill
          </Button>
        }
      />

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Monthly income"  value={formatCurrency(totalIncome)} sub="Combined" icon={TrendingUp} iconClass="bg-green-50 text-green-600" />
        <StatCard label="Fixed bills"     value={formatCurrency(totalBills)} sub={`${percentage(totalBills, totalIncome)}% of income`} icon={DollarSign} iconClass="bg-amber-50 text-amber-600" />
        <StatCard label="Net savings"     value={formatCurrency(savings)} sub={`${savingsPct}% saved`} icon={TrendingUp} iconClass="bg-blue-50 text-blue-600" />
        <StatCard label="Overdue"         value={bills.filter(b=>b.status==='OVERDUE').length} sub="Bills need attention" icon={AlertCircle} iconClass="bg-red-50 text-red-500" />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-100 p-1 rounded-xl w-fit">
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn('px-4 py-2 rounded-lg text-sm font-medium transition-all', tab === t ? 'bg-white text-surface-900 shadow-sm' : 'text-surface-500 hover:text-surface-700')}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Overview tab */}
      {tab === 'Overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-4">
            {/* Income vs spending */}
            <Card className="p-5">
              <CardTitle className="mb-4">Income vs spending — {format(new Date(), 'MMM yyyy')}</CardTitle>
              <div className="space-y-3">
                {[
                  { label: 'Housing', value: 2100, color: 'progress-blue', pct: percentage(2100, totalIncome) },
                  { label: 'Insurance', value: 900, color: 'progress-amber', pct: percentage(900, totalIncome) },
                  { label: 'Education', value: 630, color: 'progress-green', pct: percentage(630, totalIncome) },
                  { label: 'Debt repayment', value: 700, color: 'progress-red', pct: percentage(700, totalIncome) },
                  { label: 'Investments', value: 650, color: 'progress-blue', pct: percentage(650, totalIncome) },
                  { label: 'Savings', value: savings, color: 'progress-green', pct: savingsPct },
                ].map(row => (
                  <div key={row.label}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-surface-600">{row.label}</span>
                      <span className="font-medium text-surface-800">{formatCurrency(row.value)} ({row.pct}%)</span>
                    </div>
                    <div className="progress-bar">
                      <div className={cn(row.color, 'transition-all duration-700')} style={{ width: `${row.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Alerts */}
            {bills.filter(b => b.status !== 'PAID').length > 0 && (
              <Card className="p-5">
                <CardTitle className="mb-3">⚠ Needs attention</CardTitle>
                <div className="space-y-2">
                  {bills.filter(b => b.status !== 'PAID').slice(0,5).map(bill => (
                    <div key={bill.id} className="flex items-center gap-3 p-3 rounded-xl bg-surface-50">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-surface-800">{bill.label}</p>
                        <p className="text-xs text-surface-400">{bill.category} · Due {bill.dueDay ? `day ${bill.dueDay}` : 'this month'}</p>
                      </div>
                      <p className="text-sm font-semibold text-surface-900">{formatCurrency(bill.amount)}</p>
                      <span className={cn(STATUS_CLASS[bill.status] || 'badge-gray', 'badge')}>{bill.status?.replace('_', ' ').toLowerCase()}</span>
                      <button
                        className="btn btn-sm bg-green-50 text-green-700 hover:bg-green-100 border border-green-200 flex items-center gap-1"
                        onClick={() => markPaid.mutate(bill.id)}
                      >
                        <Check className="w-3 h-3" /> Pay
                      </button>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>

          {/* Right: summary */}
          <div className="space-y-4">
            <Card className="p-5">
              <CardTitle className="mb-4">Monthly summary</CardTitle>
              <div className="space-y-3">
                <div className="flex justify-between py-2 border-b border-surface-100 text-sm">
                  <span className="text-surface-500">Total income</span>
                  <span className="font-semibold text-green-600">{formatCurrency(totalIncome)}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-surface-100 text-sm">
                  <span className="text-surface-500">Fixed bills</span>
                  <span className="font-semibold text-surface-800">-{formatCurrency(totalBills)}</span>
                </div>
                <div className="flex justify-between py-2 text-sm font-semibold">
                  <span className="text-surface-700">Net savings</span>
                  <span className="text-green-600">{formatCurrency(savings)}</span>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-surface-100">
                <div className="flex items-center justify-between text-xs text-surface-500 mb-2">
                  <span>Savings rate</span><span className="font-semibold text-green-600">{savingsPct}%</span>
                </div>
                <ProgressBar value={savings} max={totalIncome} variant="green" />
                <p className="text-xs text-surface-400 mt-1.5">Target: 10–20% of income</p>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Bills tab */}
      {tab === 'Bills & expenses' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-50 border-b border-surface-100">
                <tr>
                  {['Category', 'Description', 'Amount', 'Due', 'Status', 'Action'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-surface-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-50">
                {bills.map(bill => (
                  <tr key={bill.id} className="hover:bg-surface-50 transition-colors">
                    <td className="px-4 py-3">
                      <span className={cn('badge', CAT_COLORS[bill.category] || 'badge-gray')}>{bill.category}</span>
                    </td>
                    <td className="px-4 py-3 font-medium text-surface-800">{bill.label}</td>
                    <td className="px-4 py-3 font-semibold text-surface-900">{formatCurrency(bill.amount)}</td>
                    <td className="px-4 py-3 text-surface-500">{bill.dueDay ? `Day ${bill.dueDay}` : '—'}</td>
                    <td className="px-4 py-3">
                      <span className={cn('badge', STATUS_CLASS[bill.status])}>{bill.status?.replace('_', ' ').toLowerCase()}</span>
                    </td>
                    <td className="px-4 py-3">
                      {bill.status !== 'PAID' && (
                        <button
                          className="btn btn-sm bg-green-50 text-green-700 hover:bg-green-100 border border-green-200 flex items-center gap-1 text-xs"
                          onClick={() => markPaid.mutate(bill.id)}
                        >
                          <Check className="w-3 h-3" /> Mark paid
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                <tr className="bg-surface-50 font-semibold">
                  <td className="px-4 py-3" colSpan={2}>Total</td>
                  <td className="px-4 py-3 text-surface-900">{formatCurrency(bills.filter(b=>b.type!=='INCOME').reduce((s,b)=>s+b.amount,0))}</td>
                  <td colSpan={3} />
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Loans tab */}
      {tab === 'Loans' && (
        <div className="space-y-4">
          {[
            { name: 'Home mortgage', icon: '🏠', total: 248000, remaining: 163200, monthly: 2100, rate: 3.8, payoff: 'Mar 2048' },
            { name: 'Car loan',      icon: '🚗', total: 28000,  remaining: 12400,  monthly: 380,  rate: 4.9, payoff: 'Mar 2029' },
            { name: 'Credit card',   icon: '💳', total: 5000,   remaining: 2180,   monthly: 320,  rate: 21.9,payoff: 'Jan 2026' },
          ].map(loan => {
            const paidPct = percentage(loan.total - loan.remaining, loan.total)
            return (
              <Card key={loan.name} className="p-5">
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-2xl">{loan.icon}</span>
                  <div className="flex-1">
                    <p className="font-semibold text-surface-900">{loan.name}</p>
                    <p className="text-xs text-surface-400">{loan.rate}% APR · Payoff: {loan.payoff}</p>
                  </div>
                  <Badge variant={loan.rate > 10 ? 'red' : 'green'}>{loan.rate}% APR</Badge>
                </div>
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="text-center p-3 bg-surface-50 rounded-xl">
                    <p className="text-base font-bold text-surface-900">{formatCurrency(loan.remaining)}</p>
                    <p className="text-xs text-surface-400 mt-0.5">Remaining</p>
                  </div>
                  <div className="text-center p-3 bg-surface-50 rounded-xl">
                    <p className="text-base font-bold text-surface-900">{formatCurrency(loan.monthly)}/mo</p>
                    <p className="text-xs text-surface-400 mt-0.5">Payment</p>
                  </div>
                  <div className="text-center p-3 bg-surface-50 rounded-xl">
                    <p className="text-base font-bold text-green-600">{paidPct}%</p>
                    <p className="text-xs text-surface-400 mt-0.5">Paid off</p>
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs text-surface-500 mb-1.5">
                    <span>Paid: {formatCurrency(loan.total - loan.remaining)}</span>
                    <span>Total: {formatCurrency(loan.total)}</span>
                  </div>
                  <ProgressBar value={loan.total - loan.remaining} max={loan.total} variant={loan.rate > 10 ? 'red' : 'green'} />
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Add bill modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add bill or expense" size="md">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Select label="Category" {...register('category')}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </Select>
            <Select label="Type" {...register('type')}>
              <option value="BILL">Bill</option>
              <option value="EXPENSE">Expense</option>
              <option value="INVESTMENT">Investment</option>
              <option value="INCOME">Income</option>
            </Select>
          </div>
          <Input label="Description" placeholder="e.g. Electricity bill" {...register('label', { required: true })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Amount ($)" type="number" step="0.01" min="0" placeholder="0.00" {...register('amount', { required: true })} />
            <Input label="Due day of month" type="number" min="1" max="31" placeholder="1–31" {...register('dueDay')} />
          </div>
          <Select label="Status" {...register('status')}>
            <option value="PLANNED">Planned</option>
            <option value="PAID">Paid</option>
            <option value="DUE_SOON">Due soon</option>
            <option value="OVERDUE">Overdue</option>
          </Select>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={isSubmitting}>Add</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
