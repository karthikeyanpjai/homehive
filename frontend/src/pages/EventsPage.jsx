import { useState } from 'react'
import { CalendarDays, Plus, MapPin, Clock, Users, Trash2, ChevronRight } from 'lucide-react'
import { format, isFuture } from 'date-fns'
import { useForm } from 'react-hook-form'
import { useEvents, useCreateEvent, useDeleteEvent } from '@/hooks/useApi'
import {
  Card, Button, Badge, Modal, Input, Select, Textarea,
  SectionHeader, EmptyState, PageLoader, ConfirmDialog, StatCard
} from '@/components/ui'
import { cn } from '@/utils/helpers'

const EVENT_TYPES = ['POTLUCK', 'BIRTHDAY', 'VACATION', 'FAMILY_GATHERING', 'DATE_NIGHT', 'OTHER']
const TYPE_BADGE = {
  POTLUCK: 'green', BIRTHDAY: 'purple', VACATION: 'blue',
  FAMILY_GATHERING: 'amber', DATE_NIGHT: 'teal', OTHER: 'gray',
}
const TYPE_EMOJI = {
  POTLUCK: '🍽️', BIRTHDAY: '🎂', VACATION: '🏖️',
  FAMILY_GATHERING: '👨‍👩‍👧‍👦', DATE_NIGHT: '💑', OTHER: '📅',
}

export default function EventsPage() {
  const [addOpen, setAddOpen]   = useState(false)
  const [selected, setSelected] = useState(null)
  const [deleteId, setDeleteId] = useState(null)

  const { data: events = [], isLoading } = useEvents()
  const createEvent = useCreateEvent()
  const deleteEvent = useDeleteEvent()

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm()

  const upcoming = events.filter(e => isFuture(new Date(e.date))).sort((a,b) => new Date(a.date) - new Date(b.date))
  const past     = events.filter(e => !isFuture(new Date(e.date)))

  async function onSubmit(values) {
    await createEvent.mutateAsync(values)
    reset()
    setAddOpen(false)
  }

  const selectedEvent = events.find(e => e.id === selected)

  if (isLoading) return <PageLoader />

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Events & planner"
        subtitle="Potlucks · Birthdays · Vacations · Gatherings"
        action={<Button variant="primary" onClick={() => setAddOpen(true)}><Plus className="w-4 h-4" /> New event</Button>}
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Upcoming"      value={upcoming.length}     sub="Events planned" icon={CalendarDays} iconClass="bg-purple-50 text-purple-500" />
        <StatCard label="This month"    value={upcoming.filter(e => new Date(e.date).getMonth() === new Date().getMonth()).length} sub="Events this month" />
        <StatCard label="Total guests"  value={events.reduce((s,e) => s + (e.guests?.length||0), 0)} sub="Across all events" />
        <StatCard label="Potluck dishes" value={events.reduce((s,e) => s + (e.potluckItems?.length||0), 0)} sub="Items claimed" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Events list */}
        <div className="lg:col-span-2 space-y-4">
          {upcoming.length === 0 && past.length === 0 ? (
            <Card className="p-6">
              <EmptyState icon={CalendarDays} title="No events yet" description="Add your first family event!" action={<Button variant="primary" onClick={() => setAddOpen(true)}><Plus className="w-4 h-4" /> Add event</Button>} />
            </Card>
          ) : (
            <>
              {upcoming.length > 0 && (
                <>
                  <p className="text-xs font-semibold text-surface-400 uppercase tracking-widest">Upcoming</p>
                  {upcoming.map(event => (
                    <EventCard
                      key={event.id}
                      event={event}
                      selected={selected === event.id}
                      onSelect={() => setSelected(selected === event.id ? null : event.id)}
                      onDelete={() => setDeleteId(event.id)}
                    />
                  ))}
                </>
              )}
              {past.length > 0 && (
                <>
                  <p className="text-xs font-semibold text-surface-400 uppercase tracking-widest mt-4">Past events</p>
                  {past.slice(0, 3).map(event => (
                    <EventCard key={event.id} event={event} selected={false} onSelect={() => {}} onDelete={() => setDeleteId(event.id)} isPast />
                  ))}
                </>
              )}
            </>
          )}
        </div>

        {/* Detail panel */}
        <div>
          {selectedEvent ? (
            <Card className="p-5 sticky top-4">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{TYPE_EMOJI[selectedEvent.type]}</span>
                  <div>
                    <h3 className="font-semibold text-surface-900">{selectedEvent.title}</h3>
                    <p className="text-xs text-surface-400">{format(new Date(selectedEvent.date), 'EEEE, MMM d yyyy')}</p>
                  </div>
                </div>
              </div>

              {selectedEvent.location && (
                <div className="flex items-center gap-2 text-sm text-surface-600 mb-3">
                  <MapPin className="w-3.5 h-3.5 text-surface-400" /> {selectedEvent.location}
                </div>
              )}
              {selectedEvent.time && (
                <div className="flex items-center gap-2 text-sm text-surface-600 mb-3">
                  <Clock className="w-3.5 h-3.5 text-surface-400" /> {selectedEvent.time}
                </div>
              )}
              {selectedEvent.notes && (
                <p className="text-sm text-surface-500 italic mb-4 p-3 bg-brand-50 rounded-xl">{selectedEvent.notes}</p>
              )}

              {selectedEvent.guests?.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs font-semibold text-surface-500 uppercase tracking-wide mb-2">Guests ({selectedEvent.guests.length})</p>
                  <div className="space-y-1.5">
                    {selectedEvent.guests.map((g, i) => (
                      <div key={i} className="flex items-center justify-between text-sm">
                        <span className="text-surface-700">{g.name}</span>
                        <span className={cn('badge text-2xs', g.rsvp === 'YES' ? 'badge-green' : g.rsvp === 'NO' ? 'badge-red' : g.rsvp === 'MAYBE' ? 'badge-amber' : 'badge-gray')}>
                          {g.rsvp?.toLowerCase()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedEvent.potluckItems?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-surface-500 uppercase tracking-wide mb-2">Potluck dishes</p>
                  <div className="space-y-1.5">
                    {selectedEvent.potluckItems.map((p, i) => (
                      <div key={i} className="flex items-center justify-between text-sm">
                        <span className="text-surface-700">{p.dish}</span>
                        <span className="text-xs text-surface-400">{p.broughtBy}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          ) : (
            <Card className="p-6">
              <EmptyState icon={CalendarDays} title="Select an event" description="Click an event card to view details, guests, and potluck assignments." />
            </Card>
          )}
        </div>
      </div>

      {/* Add event modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="New event" size="md">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Event name" placeholder="Johnson Family Potluck" {...register('title', { required: true })} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Type" {...register('type', { required: true })}>
              {EVENT_TYPES.map(t => <option key={t} value={t}>{t.replace('_', ' ').toLowerCase()}</option>)}
            </Select>
            <Input label="Date" type="date" {...register('date', { required: true })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Time" type="time" {...register('time')} />
            <Input label="Location" placeholder="Address or venue" {...register('location')} />
          </div>
          <Textarea label="Notes" placeholder="Any details or reminders…" {...register('notes')} />
          <div className="flex gap-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={isSubmitting}>Create event</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Delete event?"
        message="This event and all its data will be removed."
        onConfirm={() => deleteEvent.mutate(deleteId, { onSuccess: () => setDeleteId(null) })}
        loading={deleteEvent.isPending}
      />
    </div>
  )
}

function EventCard({ event, selected, onSelect, onDelete, isPast = false }) {
  const d = new Date(event.date)
  return (
    <Card
      className={cn('p-4 cursor-pointer transition-all', selected && 'ring-2 ring-brand-400', isPast && 'opacity-60')}
      onClick={onSelect}
    >
      <div className="flex items-center gap-4">
        <div className="w-12 text-center bg-surface-50 rounded-xl p-2 border border-surface-100 flex-shrink-0">
          <p className="text-2xs font-bold text-surface-400 uppercase">{format(d, 'MMM')}</p>
          <p className="text-xl font-bold text-surface-900 leading-none">{format(d, 'd')}</p>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-base">{TYPE_EMOJI[event.type]}</span>
            <h4 className="font-semibold text-surface-900 text-sm truncate">{event.title}</h4>
            <Badge variant={TYPE_BADGE[event.type] || 'gray'} className="ml-auto flex-shrink-0 text-2xs">
              {event.type?.replace('_', ' ').toLowerCase()}
            </Badge>
          </div>
          <div className="flex items-center gap-3 text-xs text-surface-400">
            {event.time && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{event.time}</span>}
            {event.location && <span className="flex items-center gap-1 truncate"><MapPin className="w-3 h-3" />{event.location.split('·')[0].trim()}</span>}
            {event.guests?.length > 0 && <span className="flex items-center gap-1"><Users className="w-3 h-3" />{event.guests.length} guests</span>}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            className="w-7 h-7 rounded-lg flex items-center justify-center text-surface-300 hover:text-red-400 hover:bg-red-50 transition-colors"
            onClick={(e) => { e.stopPropagation(); onDelete() }}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <ChevronRight className={cn('w-4 h-4 text-surface-300 transition-transform', selected && 'rotate-90')} />
        </div>
      </div>
    </Card>
  )
}
