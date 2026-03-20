import { useState } from 'react'
import { ShoppingCart, Plus, Trash2, Check } from 'lucide-react'
import { useForm } from 'react-hook-form'
import {
  useGrocery, useCreateGroceryItem, useMarkGroceryPurchased, useDeleteGroceryItem
} from '@/hooks/useApi'
import {
  Card, Button, Input, Select, SectionHeader, EmptyState, Badge,
  PageLoader, ProgressBar, StatCard
} from '@/components/ui'
import { cn, formatCurrency, getWeekStart, percentage } from '@/utils/helpers'
import { format } from 'date-fns'

const CATEGORIES = ['Produce', 'Dairy', 'Meat', 'Pantry', 'Frozen', 'Snacks', 'Beverages', 'Bakery', 'Personal Care', 'Other']
const CAT_COLORS = {
  Produce: 'bg-green-100 text-green-800', Dairy: 'bg-blue-100 text-blue-800',
  Meat: 'bg-red-100 text-red-800', Pantry: 'bg-amber-100 text-amber-800',
  Frozen: 'bg-sky-100 text-sky-800', Snacks: 'bg-purple-100 text-purple-800',
  Beverages: 'bg-teal-100 text-teal-800', Bakery: 'bg-orange-100 text-orange-800',
  'Personal Care': 'bg-pink-100 text-pink-800', Other: 'bg-surface-100 text-surface-600',
}

const WEEKLY_BUDGET = 250

export default function GroceryPage() {
  const [activeCategory, setActiveCategory] = useState('All')
  const weekStart = getWeekStart()
  const weekOf    = format(weekStart, 'yyyy-MM-dd')

  const { data: items = [], isLoading } = useGrocery(weekOf)
  const createItem   = useCreateGroceryItem()
  const markPurchased = useMarkGroceryPurchased()
  const deleteItem   = useDeleteGroceryItem()

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    defaultValues: { category: 'Produce', quantity: 1, estimatedCost: '' },
  })

  async function onSubmit(values) {
    await createItem.mutateAsync({ ...values, weekOf })
    reset({ category: values.category, quantity: 1, estimatedCost: '' })
  }

  const totalSpend    = items.reduce((s, i) => s + (i.estimatedCost || 0), 0)
  const purchasedSpend = items.filter(i => i.purchased).reduce((s, i) => s + (i.estimatedCost || 0), 0)
  const pendingCount  = items.filter(i => !i.purchased).length

  const categories = ['All', ...CATEGORIES.filter(c => items.some(i => i.category === c))]
  const filtered   = activeCategory === 'All' ? items : items.filter(i => i.category === activeCategory)

  // Group by category
  const grouped = filtered.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = []
    acc[item.category].push(item)
    return acc
  }, {})

  if (isLoading) return <PageLoader />

  return (
    <div className="space-y-5">
      <SectionHeader title="Grocery list" subtitle={`Week of ${format(weekStart, 'MMM d')}`} />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total items"    value={items.length}          sub={`${pendingCount} remaining`} icon={ShoppingCart} iconClass="bg-green-50 text-green-600" />
        <StatCard label="Purchased"      value={items.filter(i=>i.purchased).length} sub="Items checked off" />
        <StatCard label="Estimated spend" value={formatCurrency(totalSpend)} sub={`of ${formatCurrency(WEEKLY_BUDGET)} budget`} />
        <StatCard label="Budget used"    value={`${percentage(totalSpend, WEEKLY_BUDGET)}%`} sub={totalSpend > WEEKLY_BUDGET ? '⚠ Over budget' : 'On track'} />
      </div>

      {/* Budget bar */}
      <Card className="px-5 py-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-medium text-surface-700">Weekly budget</p>
          <p className="text-sm font-semibold text-surface-900">{formatCurrency(totalSpend)} / {formatCurrency(WEEKLY_BUDGET)}</p>
        </div>
        <ProgressBar
          value={totalSpend}
          max={WEEKLY_BUDGET}
          variant={totalSpend > WEEKLY_BUDGET ? 'red' : totalSpend > WEEKLY_BUDGET * 0.8 ? 'amber' : 'green'}
        />
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Items list */}
        <div className="lg:col-span-2 space-y-4">
          {/* Add item form */}
          <Card className="p-4">
            <p className="text-sm font-semibold text-surface-800 mb-3">Add item</p>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="flex gap-2 flex-wrap">
                <Input
                  placeholder="Item name…"
                  className="flex-1 min-w-32"
                  wrapperClass="flex-1 min-w-32"
                  {...register('name', { required: true })}
                />
                <Select wrapperClass="w-32" {...register('category')}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </Select>
                <Input type="number" placeholder="Qty" className="w-16" wrapperClass="w-16" step="0.5" min="0" {...register('quantity')} />
                <Input type="number" placeholder="$" className="w-20" wrapperClass="w-20" step="0.01" min="0" {...register('estimatedCost')} />
                <Button type="submit" variant="primary" size="md" loading={isSubmitting}>
                  <Plus className="w-4 h-4" /> Add
                </Button>
              </div>
            </form>
          </Card>

          {/* Category filter tabs */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={cn(
                  'flex-shrink-0 text-xs font-medium px-3 py-1.5 rounded-full transition-all',
                  activeCategory === cat
                    ? 'bg-surface-900 text-white'
                    : 'bg-white border border-surface-200 text-surface-600 hover:border-surface-300'
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Grouped items */}
          {Object.keys(grouped).length === 0 ? (
            <Card className="p-6">
              <EmptyState icon={ShoppingCart} title="List is empty" description="Add your first grocery item above." />
            </Card>
          ) : (
            Object.entries(grouped).map(([category, catItems]) => (
              <Card key={category} className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className={cn('badge', CAT_COLORS[category] || 'badge-gray')}>{category}</span>
                  <span className="text-xs text-surface-400">{catItems.length} items · {formatCurrency(catItems.reduce((s,i)=>s+(i.estimatedCost||0),0))}</span>
                </div>
                <div className="space-y-1.5">
                  {catItems.map(item => (
                    <div
                      key={item.id}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all',
                        item.purchased ? 'bg-green-50 opacity-70' : 'bg-surface-50 hover:bg-surface-100'
                      )}
                    >
                      <button
                        onClick={() => !item.purchased && markPurchased.mutate(item.id)}
                        className={cn(
                          'w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all',
                          item.purchased
                            ? 'bg-green-500 border-green-500'
                            : 'border-surface-300 hover:border-green-400'
                        )}
                      >
                        {item.purchased && <Check className="w-3 h-3 text-white" />}
                      </button>
                      <p className={cn('flex-1 text-sm', item.purchased ? 'line-through text-surface-400' : 'text-surface-800')}>
                        {item.name}
                      </p>
                      <span className="text-xs text-surface-400">{item.quantity} {item.unit}</span>
                      {item.estimatedCost > 0 && (
                        <span className="text-xs font-medium text-surface-600">{formatCurrency(item.estimatedCost)}</span>
                      )}
                      <button
                        onClick={() => deleteItem.mutate(item.id)}
                        className="text-surface-300 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </Card>
            ))
          )}
        </div>

        {/* Right sidebar - spend summary */}
        <div className="space-y-4">
          <Card className="p-4">
            <p className="text-sm font-semibold text-surface-800 mb-4">Spend by category</p>
            <div className="space-y-3">
              {CATEGORIES.filter(c => items.some(i => i.category === c)).map(cat => {
                const catItems = items.filter(i => i.category === cat)
                const spend    = catItems.reduce((s, i) => s + (i.estimatedCost || 0), 0)
                const pct      = totalSpend > 0 ? percentage(spend, totalSpend) : 0
                return (
                  <div key={cat}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-surface-600">{cat}</span>
                      <span className="font-medium text-surface-800">{formatCurrency(spend)}</span>
                    </div>
                    <ProgressBar value={spend} max={totalSpend} />
                  </div>
                )
              })}
            </div>
          </Card>

          <Card className="p-4">
            <p className="text-sm font-semibold text-surface-800 mb-3">Shopping progress</p>
            <div className="text-center py-3">
              <p className="text-4xl font-bold text-surface-900">
                {items.length > 0 ? Math.round((items.filter(i=>i.purchased).length / items.length) * 100) : 0}%
              </p>
              <p className="text-sm text-surface-500 mt-1">items purchased</p>
            </div>
            <ProgressBar value={items.filter(i=>i.purchased).length} max={Math.max(1, items.length)} variant="green" />
          </Card>
        </div>
      </div>
    </div>
  )
}
