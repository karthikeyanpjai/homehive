import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, CheckSquare, Trash2, ChevronRight, CalendarDays, User, Flag } from 'lucide-react'
import {
  useTasks, useUsers, useCreateTask, useUpdateTaskStatus, useDeleteTask
} from '@/hooks/useApi'
import {
  Card, Button, Badge, Modal, Input, Select, Textarea,
  PageLoader, EmptyState, SectionHeader, ConfirmDialog
} from '@/components/ui'
import {
  cn, TASK_STATUS_CONFIG, getMemberColorById, initials,
  formatDate, isToday, isDueSoon, isOverdue
} from '@/utils/helpers'
import { useAuthStore } from '@/context/authStore'
import toast from 'react-hot-toast'

const STATUSES = ['PLANNED', 'STARTED', 'IN_PROGRESS', 'COMPLETED']

const schema = z.object({
  title:       z.string().min(1, 'Task title is required'),
  description: z.string().optional(),
  priority:    z.enum(['LOW', 'MEDIUM', 'HIGH']),
  dueDate:     z.string().optional(),
  assigneeId:  z.string().optional(),
})

export default function TasksPage() {
  const { user: currentUser } = useAuthStore()
  const [filterMember, setFilterMember] = useState('all')
  const [addOpen,  setAddOpen]  = useState(false)
  const [deleteId, setDeleteId] = useState(null)

  const { data: tasks = [], isLoading } = useTasks()
  const { data: users = [] }            = useUsers()
  const createTask   = useCreateTask()
  const updateStatus = useUpdateTaskStatus()
  const deleteTask   = useDeleteTask()

  const {
    register, handleSubmit, reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { priority: 'MEDIUM' },
  })

  const filtered = filterMember === 'all'
    ? tasks
    : tasks.filter(t => t.assigneeId === filterMember)

  async function onSubmit(values) {
    // Auto-assign to the current logged-in user if no assignee chosen
    const payload = {
      ...values,
      assigneeId: values.assigneeId || currentUser?.id,
    }
    try {
      await createTask.mutateAsync(payload)
      reset()
      setAddOpen(false)
    } catch (err) {
      // error toast handled in useCreateTask hook
    }
  }

  function dueBadge(task) {
    if (!task.dueDate || task.status === 'COMPLETED') return null
    if (isOverdue(task.dueDate)) return <Badge variant="red">Overdue</Badge>
    if (isToday(task.dueDate))   return <Badge variant="amber">Today</Badge>
    if (isDueSoon(task.dueDate)) return <Badge variant="blue">Soon</Badge>
    return null
  }

  if (isLoading) return <PageLoader />

  return (
    <div>
      <SectionHeader
        title="Task tracker"
        subtitle="Move tasks forward — Planned → Started → In Progress → Completed"
        action={
          <Button variant="primary" onClick={() => setAddOpen(true)}>
            <Plus className="w-4 h-4" /> Add task
          </Button>
        }
      />

      {/* Member filter */}
      <div className="flex items-center gap-2 mb-5 overflow-x-auto no-scrollbar pb-1">
        <span className="text-xs text-surface-400 flex-shrink-0">Filter:</span>
        <button
          onClick={() => setFilterMember('all')}
          className={cn('badge flex-shrink-0 cursor-pointer transition-all', filterMember === 'all' ? 'bg-surface-800 text-white' : 'badge-gray')}
        >
          All members
        </button>
        {users.map(u => {
          const { bg, text } = getMemberColorById(u.id)
          return (
            <button
              key={u.id}
              onClick={() => setFilterMember(u.id)}
              className={cn(
                'badge flex-shrink-0 cursor-pointer transition-all gap-1.5',
                filterMember === u.id ? `${bg} ${text} ring-1 ring-current/30` : 'badge-gray'
              )}
            >
              <span>{initials(`${u.firstName} ${u.lastName}`)}</span>
              {u.firstName}
            </button>
          )
        })}
      </div>

      {/* Kanban columns */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {STATUSES.map(status => {
          const config   = TASK_STATUS_CONFIG[status]
          const colTasks = filtered.filter(t => t.status === status)
          const colColors = {
            PLANNED:     'bg-surface-50 border-surface-200',
            STARTED:     'bg-blue-50/50 border-blue-200',
            IN_PROGRESS: 'bg-amber-50/50 border-amber-200',
            COMPLETED:   'bg-green-50/50 border-green-200',
          }
          const dotColors = {
            PLANNED: 'bg-surface-400', STARTED: 'bg-blue-500',
            IN_PROGRESS: 'bg-amber-500', COMPLETED: 'bg-green-500',
          }

          return (
            <div key={status}>
              <div className="flex items-center gap-2 mb-3">
                <div className={`w-2 h-2 rounded-full ${dotColors[status]}`} />
                <span className="text-xs font-semibold text-surface-600 uppercase tracking-wide">{config.label}</span>
                <span className="ml-auto text-xs font-medium text-surface-400 bg-white rounded-full px-2 py-0.5 border border-surface-200">
                  {colTasks.length}
                </span>
              </div>

              <div className={`min-h-32 rounded-2xl border p-2.5 space-y-2 ${colColors[status]}`}>
                {colTasks.length === 0 && (
                  <p className="text-center text-xs text-surface-300 py-6">No tasks</p>
                )}
                {colTasks.map(task => {
                  const assignee = users.find(u => u.id === task.assigneeId)
                  const { bg, text } = getMemberColorById(task.assigneeId)
                  return (
                    <div
                      key={task.id}
                      className={cn(
                        'bg-white rounded-xl p-3 shadow-card border border-surface-100 hover:shadow-card-md transition-all cursor-pointer group',
                        task.status === 'COMPLETED' && 'opacity-60'
                      )}
                    >
                      <p className={cn('text-sm font-medium text-surface-800 mb-2 leading-snug', task.status === 'COMPLETED' && 'line-through')}>
                        {task.title}
                      </p>

                      {task.description && (
                        <p className="text-xs text-surface-400 mb-2 line-clamp-2">{task.description}</p>
                      )}

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {assignee && (
                          <div className={`avatar-sm ${bg} ${text}`}>
                            {initials(`${assignee.firstName} ${assignee.lastName}`)}
                          </div>
                        )}
                        {task.dueDate && (
                          <span className="text-2xs text-surface-400 flex items-center gap-0.5">
                            <CalendarDays className="w-3 h-3" />
                            {formatDate(task.dueDate, { month: 'short', day: 'numeric' })}
                          </span>
                        )}
                        {dueBadge(task)}
                        <Badge variant={task.priority === 'HIGH' ? 'red' : task.priority === 'LOW' ? 'gray' : 'amber'}>
                          {task.priority?.toLowerCase()}
                        </Badge>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1 mt-2.5 pt-2.5 border-t border-surface-100 opacity-0 group-hover:opacity-100 transition-opacity">
                        {config.next && (
                          <button
                            className="text-2xs text-brand-600 font-medium flex items-center gap-0.5 hover:text-brand-700"
                            onClick={() => updateStatus.mutate({ id: task.id, status: config.next })}
                          >
                            Move to {TASK_STATUS_CONFIG[config.next].label} <ChevronRight className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          className="ml-auto text-surface-300 hover:text-red-400 transition-colors"
                          onClick={() => setDeleteId(task.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Add Task Modal ───────────────────────────── */}
      <Modal open={addOpen} onClose={() => { reset(); setAddOpen(false) }} title="Create new task" size="md">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

          {/* Title */}
          <Input
            label="Task title"
            placeholder="What needs to be done?"
            error={errors.title?.message}
            {...register('title')}
          />

          {/* Description */}
          <Textarea
            label="Description"
            placeholder="Add any notes, details or steps…"
            rows={3}
            {...register('description')}
          />

          {/* Priority + Due date row */}
          <div className="grid grid-cols-2 gap-3">
            {/* Priority */}
            <div className="space-y-1">
              <label className="label flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5 text-surface-400" /> Priority
              </label>
              <select
                className="input appearance-none cursor-pointer"
                {...register('priority')}
              >
                <option value="LOW">🟢 Low</option>
                <option value="MEDIUM">🟡 Medium</option>
                <option value="HIGH">🔴 High</option>
              </select>
            </div>

            {/* Due Date with calendar icon */}
            <div className="space-y-1">
              <label className="label flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5 text-surface-400" /> Due date
              </label>
              <div className="relative">
                <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400 pointer-events-none" />
                <input
                  type="date"
                  className="input pl-9"
                  min={new Date().toISOString().split('T')[0]}
                  {...register('dueDate')}
                />
              </div>
            </div>
          </div>

          {/* Optional: assign to (defaults to current user) */}
          <div className="space-y-1">
            <label className="label flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-surface-400" /> Assign to
              <span className="text-2xs text-surface-400 font-normal ml-1">(defaults to you)</span>
            </label>
            <select
              className="input appearance-none cursor-pointer"
              {...register('assigneeId')}
              defaultValue=""
            >
              <option value="">Myself ({currentUser?.firstName})</option>
              {users
                .filter(u => u.id !== currentUser?.id)
                .map(u => (
                  <option key={u.id} value={u.id}>
                    {u.firstName} {u.lastName}
                  </option>
                ))}
            </select>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-1">
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              onClick={() => { reset(); setAddOpen(false) }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="flex-1"
              loading={isSubmitting || createTask.isPending}
            >
              <Plus className="w-4 h-4" /> Create Task
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Delete task?"
        message="This task will be permanently removed."
        onConfirm={() => deleteTask.mutate(deleteId, { onSuccess: () => setDeleteId(null) })}
        loading={deleteTask.isPending}
      />
    </div>
  )
}
