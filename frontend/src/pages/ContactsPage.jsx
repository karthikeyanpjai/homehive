// ── ContactsPage ──────────────────────────────────────────
import { useState } from 'react'
import { BookUser, Plus, Phone, MapPin, Search, Trash2, MessageCircle } from 'lucide-react'
import { useContacts, useCreateContact, useDeleteContact } from '@/hooks/useApi'
import { Card, SectionHeader, EmptyState, PageLoader, Button, Modal, Input, ConfirmDialog } from '@/components/ui'
import { cn, initials, getMemberColorById } from '@/utils/helpers'
import { useForm } from 'react-hook-form'

export default function ContactsPage() {
  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [deleteId, setDeleteId] = useState(null)
  const { data: contacts = [], isLoading } = useContacts(search)
  const createContact = useCreateContact()
  const deleteContact = useDeleteContact()
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm()

  async function onSubmit(values) {
    await createContact.mutateAsync(values)
    reset(); setAddOpen(false)
  }

  if (isLoading) return <PageLoader />

  return (
    <div className="space-y-5">
      <SectionHeader title="Family directory" subtitle="Shared contacts · No more lost numbers"
        action={<Button variant="primary" onClick={() => setAddOpen(true)}><Plus className="w-4 h-4" /> Add contact</Button>} />
      <div className="flex items-center gap-2 bg-white border border-surface-200 rounded-xl px-3.5 py-2.5 max-w-sm">
        <Search className="w-4 h-4 text-surface-400" />
        <input type="text" placeholder="Search contacts…" value={search} onChange={e => setSearch(e.target.value)} className="bg-transparent text-sm text-surface-700 placeholder-surface-400 flex-1 focus:outline-none" />
      </div>
      {contacts.length === 0 ? (
        <Card className="p-6"><EmptyState icon={BookUser} title="No contacts yet" description="Add family members, doctors, babysitters, and friends." action={<Button variant="primary" onClick={() => setAddOpen(true)}>Add first contact</Button>} /></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {contacts.map((c, i) => {
            const { bg, text } = getMemberColorById(c.id)
            return (
              <Card key={c.id} className="p-4 flex items-center gap-3 hover:shadow-card-md transition-all">
                <div className={cn('avatar-lg', bg, text)}>{initials(c.name)}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-surface-900">{c.name}</p>
                  <p className="text-xs text-surface-500">{c.role}</p>
                  {c.phone && <p className="text-xs text-surface-400 mt-0.5 flex items-center gap-1"><Phone className="w-3 h-3" />{c.phone}</p>}
                  {c.address && <p className="text-xs text-surface-400 truncate flex items-center gap-1"><MapPin className="w-3 h-3" />{c.address}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                  <button className="w-7 h-7 rounded-lg flex items-center justify-center text-surface-300 hover:text-blue-500 hover:bg-blue-50 transition-colors"><MessageCircle className="w-3.5 h-3.5" /></button>
                  <button onClick={() => setDeleteId(c.id)} className="w-7 h-7 rounded-lg flex items-center justify-center text-surface-300 hover:text-red-400 hover:bg-red-50 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </Card>
            )
          })}
        </div>
      )}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add contact" size="sm">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Full name" placeholder="Grandma Rose" {...register('name',{required:true})} />
          <Input label="Role / relationship" placeholder="Grandmother" {...register('role',{required:true})} />
          <Input label="Phone" placeholder="(559) 555-0142" {...register('phone')} />
          <Input label="Email" type="email" placeholder="grandma@email.com" {...register('email')} />
          <Input label="Address" placeholder="14 Oak Lane, Tulare CA" {...register('address')} />
          <div className="flex gap-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" className="flex-1" loading={isSubmitting}>Add</Button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} title="Remove contact?" message="This contact will be removed from the family directory." onConfirm={() => deleteContact.mutate(deleteId, { onSuccess: () => setDeleteId(null) })} loading={deleteContact.isPending} />
    </div>
  )
}
