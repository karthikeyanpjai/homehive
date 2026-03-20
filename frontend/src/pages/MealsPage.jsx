// ── MealsPage ─────────────────────────────────────────────
import { useState } from 'react'
import { UtensilsCrossed, ThumbsUp } from 'lucide-react'
import { format, startOfWeek, addDays } from 'date-fns'
import { useMeals, useUpdateMealDay } from '@/hooks/useApi'
import { Card, SectionHeader, PageLoader, Input, Button } from '@/components/ui'
import { cn } from '@/utils/helpers'

const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
const MEALS = ['breakfast','lunch','dinner']

export default function MealsPage() {
  const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')
  const { data: plans = [], isLoading } = useMeals(weekStart)
  const updateDay = useUpdateMealDay()
  const [editCell, setEditCell] = useState(null)
  const [editValue, setEditValue] = useState('')

  function getPlan(day) { return plans.find(p => p.dayOfWeek === day) || {} }

  function startEdit(day, meal, current) {
    setEditCell(`${day}-${meal}`)
    setEditValue(current || '')
  }

  async function saveEdit(day, meal) {
    const plan = getPlan(day)
    await updateDay.mutateAsync({ day, weekOf: weekStart, [meal]: editValue })
    setEditCell(null)
  }

  if (isLoading) return <PageLoader />

  return (
    <div className="space-y-5">
      <SectionHeader title="Meal planner" subtitle={`Week of ${format(new Date(weekStart), 'MMM d')}`} />
      <Card className="p-5 overflow-x-auto">
        <div className="min-w-[600px]">
          <div className="grid grid-cols-8 gap-2 mb-2">
            <div />
            {DAYS.map(d => (
              <div key={d} className="text-center text-xs font-semibold text-surface-500 uppercase tracking-wide">
                {d.slice(0,3)}
              </div>
            ))}
          </div>
          {MEALS.map(meal => (
            <div key={meal} className="grid grid-cols-8 gap-2 mb-2">
              <div className="flex items-center">
                <span className="text-xs font-semibold text-surface-400 uppercase">{meal}</span>
              </div>
              {DAYS.map(day => {
                const plan = getPlan(day)
                const value = plan[meal] || ''
                const cellKey = `${day}-${meal}`
                const isEditing = editCell === cellKey
                return (
                  <div key={day} className={cn('rounded-xl p-2 min-h-14 border transition-all cursor-pointer', value ? 'bg-surface-50 border-surface-200 hover:border-brand-300' : 'border-dashed border-surface-200 hover:border-brand-300 hover:bg-brand-50')} onClick={() => !isEditing && startEdit(day, meal, value)}>
                    {isEditing ? (
                      <div className="flex flex-col gap-1">
                        <input autoFocus value={editValue} onChange={e => setEditValue(e.target.value)} onKeyDown={e => e.key === 'Enter' && saveEdit(day, meal)} onBlur={() => saveEdit(day, meal)} className="text-xs w-full bg-transparent focus:outline-none text-surface-800" placeholder="Add meal…" />
                      </div>
                    ) : (
                      <p className={cn('text-xs leading-snug', value ? 'text-surface-700 font-medium' : 'text-surface-300 italic')}>
                        {value || '+ Add'}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </Card>
      <Card className="p-4">
        <p className="text-sm font-semibold text-surface-800 mb-1">Tip</p>
        <p className="text-xs text-surface-500">Click any cell to edit a meal. Dinner votes automatically sync ingredients to your grocery list.</p>
      </Card>
    </div>
  )
}
