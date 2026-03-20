// ── ProfilePage ───────────────────────────────────────────
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { User, Copy, Check, LogOut, UserPlus, X } from 'lucide-react'
import { useAuthStore } from '@/context/authStore'
import { authService, familyService } from '@/services/apiServices'
import { Card, SectionHeader, Button, Input, Select } from '@/components/ui'
import { cn, initials, getMemberColorById } from '@/utils/helpers'
import { useNavigate } from 'react-router-dom'
import { useUsers } from '@/hooks/useApi'
import { useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

export default function ProfilePage() {
  const { user, family, updateUser, logout } = useAuthStore()
  const { data: members = [] } = useUsers()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [copied, setCopied] = useState(false)
  const [addMemberOpen, setAddMemberOpen] = useState(false)
  const [addLoading, setAddLoading] = useState(false)

  const isAdmin = ['ADMIN', 'PARENT'].includes(user?.role)

  const { register, handleSubmit, formState: { isSubmitting } } = useForm({
    defaultValues: { firstName: user?.firstName || '', lastName: user?.lastName || '' },
  })
  const { register: regMember, handleSubmit: handleMember, reset: resetMember, formState: { errors: memberErrors } } = useForm({
    defaultValues: { firstName: '', lastName: '', email: '', password: '', memberType: '' },
  })

  const { bg, text } = getMemberColorById(user?.id || '')

  async function onSubmit(values) {
    try {
      const { data } = await authService.updateProfile(values)
      updateUser(data.user)
      toast.success('Profile updated')
    } catch { toast.error('Failed to update') }
  }

  async function copyInviteCode() {
    if (family?.inviteCode) {
      await navigator.clipboard.writeText(`homehive.app/join/${family.inviteCode}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      toast.success('Invite link copied!')
    }
  }

  async function handleLogout() {
    try { await authService.logout() } catch {}
    logout()
    navigate('/login')
  }

  async function onAddMember(values) {
    setAddLoading(true)
    try {
      await familyService.addMember(values)
      qc.invalidateQueries({ queryKey: ['users'] })
      toast.success(`${values.firstName} added to your family! 🐝`)
      resetMember()
      setAddMemberOpen(false)
    } catch (err) {
      const msg = err?.response?.data?.error || 'Failed to add member'
      toast.error(msg)
    } finally { setAddLoading(false) }
  }

  return (
    <div className="max-w-2xl space-y-5">
      <SectionHeader title="Your profile" subtitle="Manage your account and family settings" />

      {/* Personal info */}
      <Card className="p-6">
        <div className="flex items-center gap-4 mb-6 pb-5 border-b border-surface-100">
          <div className={cn('w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold', bg, text)}>
            {initials(`${user?.firstName || ''} ${user?.lastName || ''}`)}
          </div>
          <div>
            <h3 className="font-semibold text-lg text-surface-900">{user?.firstName} {user?.lastName}</h3>
            <p className="text-sm text-surface-500">{user?.email}</p>
            <div className="flex gap-2 mt-1.5">
              <span className="badge badge-amber capitalize">{user?.role?.toLowerCase()}</span>
              <span className="badge badge-gray capitalize">{user?.memberType?.toLowerCase()}</span>
            </div>
          </div>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="First name" {...register('firstName', { required: true })} />
            <Input label="Last name"  {...register('lastName',  { required: true })} />
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="md" loading={isSubmitting}>Save changes</Button>
          </div>
        </form>
      </Card>

      {/* Family members */}
      {family && (
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-surface-900">{family.name} — Members</h3>
            {isAdmin && (
              <Button variant="primary" size="sm" onClick={() => setAddMemberOpen(o => !o)}>
                <UserPlus className="w-4 h-4" />
                {addMemberOpen ? 'Cancel' : 'Add member'}
              </Button>
            )}
          </div>

          {/* Current members list */}
          <div className="space-y-2 mb-4">
            {members.map(m => {
              const { bg: mbg, text: mtxt } = getMemberColorById(m.id)
              return (
                <div key={m.id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-surface-50">
                  <div className={cn('w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0', mbg, mtxt)}>
                    {initials(`${m.firstName} ${m.lastName}`)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-surface-800">{m.firstName} {m.lastName}</p>
                    <p className="text-xs text-surface-400 capitalize">{m.memberType?.toLowerCase()} · {m.role?.toLowerCase()}</p>
                  </div>
                  {m.isOnline && <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" title="Online" />}
                </div>
              )
            })}
          </div>

          {/* Invite link */}
          <div className="py-3 border-t border-surface-100">
            <p className="text-xs text-surface-500 mb-1.5">Or share invite link</p>
            <div className="flex items-center gap-2 bg-surface-50 rounded-xl px-3 py-2 border border-surface-200">
              <span className="text-xs font-mono text-surface-600 flex-1 truncate">homehive.app/join/{family.inviteCode}</span>
              <button onClick={copyInviteCode} className="flex items-center gap-1 text-xs text-brand-600 font-medium hover:text-brand-700 shrink-0">
                {copied ? <><Check className="w-3 h-3" /> Copied!</> : <><Copy className="w-3 h-3" /> Copy</>}
              </button>
            </div>
          </div>

          {/* Add member form (parents/admins only) */}
          {isAdmin && addMemberOpen && (
            <form onSubmit={handleMember(onAddMember)} className="mt-4 pt-4 border-t border-surface-100 space-y-3">
              <p className="text-sm font-semibold text-surface-800">Add a family member</p>
              <p className="text-xs text-surface-400">Enter their details and set a temporary password. They can log in straight away.</p>
              <div className="grid grid-cols-2 gap-3">
                <Input label="First name" placeholder="Jane" {...regMember('firstName', { required: true })} error={memberErrors.firstName?.message} />
                <Input label="Last name"  placeholder="Smith" {...regMember('lastName', { required: true })} error={memberErrors.lastName?.message} />
              </div>
              <Input label="Email" type="email" placeholder="jane@family.com" {...regMember('email', { required: true })} error={memberErrors.email?.message} />
              <Input label="Temporary password" type="password" placeholder="Min 8 characters" {...regMember('password', { required: true, minLength: 8 })} error={memberErrors.password?.message} />
              <Select label="Role in family" {...regMember('memberType', { required: true })} error={memberErrors.memberType?.message}>
                <option value="">Select…</option>
                <option value="PARENT">Parent / Guardian</option>
                <option value="TEEN">Teen (13–17)</option>
                <option value="CHILD">Child (under 13)</option>
                <option value="GRANDPARENT">Grandparent</option>
                <option value="OTHER">Other</option>
              </Select>
              <div className="flex gap-2 pt-1">
                <Button type="button" variant="secondary" className="flex-1" onClick={() => { setAddMemberOpen(false); resetMember() }}>Cancel</Button>
                <Button type="submit" variant="primary" className="flex-1" loading={addLoading}>Add to family</Button>
              </div>
            </form>
          )}
        </Card>
      )}

      {/* Danger zone */}
      <Card className="p-5 border-red-100">
        <h3 className="font-semibold text-surface-900 mb-3">Account</h3>
        <Button variant="danger" onClick={handleLogout}>
          <LogOut className="w-4 h-4" /> Log out
        </Button>
      </Card>
    </div>
  )
}
