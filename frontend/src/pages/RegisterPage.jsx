import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Mail, Lock, User, Users, Home, UserPlus } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Button, Input, Select } from '@/components/ui'
import { authService } from '@/services/apiServices'
import { useAuthStore } from '@/context/authStore'
import { getApiError } from '@/utils/helpers'
import { cn } from '@/utils/helpers'

const baseSchema = {
  firstName:  z.string().min(1, 'Required'),
  lastName:   z.string().min(1, 'Required'),
  email:      z.string().email('Enter a valid email'),
  password:   z.string().min(8, 'Minimum 8 characters'),
  memberType: z.string().min(1, 'Select your role'),
}

const createSchema = z.object({ ...baseSchema, familyName: z.string().min(1, 'Family name is required') })
const joinSchema   = z.object({ ...baseSchema, familyName: z.string().min(1, 'Family name is required') })

// ── shared personal fields ──────────────────────────────────
function PersonalFields({ register, errors, watch, pwStrength, checkStrength }) {
  const pw = watch('password', '')
  const strengthColors = ['bg-red-400','bg-orange-400','bg-yellow-400','bg-green-500']
  const strengthLabels = ['Weak','Fair','Good','Strong']
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Input label="First name" placeholder="John"  icon={User} error={errors.firstName?.message} {...register('firstName')} />
        <Input label="Last name"  placeholder="Smith" error={errors.lastName?.message}              {...register('lastName')} />
      </div>
      <Input label="Email address" type="email" placeholder="you@family.com" icon={Mail} error={errors.email?.message} {...register('email')} />
      <div className="space-y-1">
        <Input
          label="Password" type="password" placeholder="Min 8 characters" icon={Lock}
          error={errors.password?.message}
          {...register('password', { onChange: (e) => checkStrength(e.target.value) })}
        />
        {pw.length > 0 && (
          <div className="space-y-1">
            <div className="flex gap-1">
              {[0,1,2,3].map(i => (
                <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i < pwStrength ? strengthColors[pwStrength-1] : 'bg-surface-200'}`} />
              ))}
            </div>
            <p className="text-xs text-surface-400">{pwStrength > 0 ? strengthLabels[pwStrength-1] : ''} password</p>
          </div>
        )}
      </div>
      <Select label="Your role in the family" error={errors.memberType?.message} {...register('memberType')}>
        <option value="">Select role…</option>
        <option value="PARENT">Parent / Guardian</option>
        <option value="TEEN">Teen (13–17)</option>
        <option value="CHILD">Child (under 13)</option>
        <option value="GRANDPARENT">Grandparent</option>
        <option value="OTHER">Other</option>
      </Select>
    </>
  )
}

// ── Create family tab ───────────────────────────────────────
function CreateFamilyForm({ onSuccess }) {
  const { setAuth } = useAuthStore()
  const navigate = useNavigate()
  const [pwStrength, setPwStrength] = useState(0)

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(createSchema),
    defaultValues: { familyName: '', firstName: '', lastName: '', email: '', password: '', memberType: '' },
  })

  function checkStrength(pw) {
    let s = 0
    if (pw.length >= 8) s++
    if (/[A-Z]/.test(pw)) s++
    if (/[0-9]/.test(pw)) s++
    if (/[^A-Za-z0-9]/.test(pw)) s++
    setPwStrength(s)
  }

  async function onSubmit(values) {
    try {
      const res = await authService.register(values)
      setAuth(res.data)
      toast.success(`Welcome to HomeHive, ${res.data.user.firstName}! 🐝`)
      navigate('/onboarding')
    } catch (err) {
      toast.error(getApiError(err))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Input
        label="Family name"
        placeholder="e.g. Vijaya Karth"
        icon={Users}
        hint="This must be unique — your family members will use this exact name to join"
        error={errors.familyName?.message}
        {...register('familyName')}
      />
      <PersonalFields register={register} errors={errors} watch={watch} pwStrength={pwStrength} checkStrength={checkStrength} />
      <Button type="submit" variant="primary" size="xl" className="w-full mt-2" loading={isSubmitting}>
        Create family &amp; continue →
      </Button>
    </form>
  )
}

// ── Join family tab ─────────────────────────────────────────
function JoinFamilyForm() {
  const { setAuth } = useAuthStore()
  const navigate = useNavigate()
  const [pwStrength, setPwStrength] = useState(0)

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(joinSchema),
    defaultValues: { familyName: '', firstName: '', lastName: '', email: '', password: '', memberType: '' },
  })

  function checkStrength(pw) {
    let s = 0
    if (pw.length >= 8) s++
    if (/[A-Z]/.test(pw)) s++
    if (/[0-9]/.test(pw)) s++
    if (/[^A-Za-z0-9]/.test(pw)) s++
    setPwStrength(s)
  }

  async function onSubmit(values) {
    try {
      const res = await authService.joinByFamilyName(values)
      setAuth(res.data)
      toast.success(`Joined ${res.data.family.name}! Welcome, ${res.data.user.firstName}! 🐝`)
      navigate('/dashboard')
    } catch (err) {
      toast.error(getApiError(err))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="p-3 bg-brand-50 border border-brand-200 rounded-xl text-sm text-brand-700">
        <p className="font-semibold mb-0.5">How to join your family</p>
        <p className="text-xs text-brand-600">Type the <strong>exact family name</strong> your family admin created (e.g. <em>Vijaya Karth</em>). Then fill in your personal details and you'll be added to the shared family dashboard.</p>
      </div>
      <Input
        label="Family name (exact)"
        placeholder="e.g. Vijaya Karth"
        icon={Home}
        hint="Must match exactly what your family admin used"
        error={errors.familyName?.message}
        {...register('familyName')}
      />
      <PersonalFields register={register} errors={errors} watch={watch} pwStrength={pwStrength} checkStrength={checkStrength} />
      <Button type="submit" variant="primary" size="xl" className="w-full mt-2" loading={isSubmitting}>
        Join family hive →
      </Button>
    </form>
  )
}

// ── Main page ───────────────────────────────────────────────
export default function RegisterPage({ isJoining = false }) {
  const { inviteCode } = useParams()
  const { setAuth } = useAuthStore()
  const navigate = useNavigate()

  // If arriving via an invite link, go straight to the invite flow
  const [tab, setTab] = useState(isJoining || inviteCode ? 'join' : 'create')

  return (
    <div>
      <div className="mb-6">
        <h2 className="font-serif text-3xl text-surface-900 mb-1">
          {tab === 'create' ? 'Create your family hive' : 'Join your family hive'}
        </h2>
        <p className="text-surface-500 text-sm">Set up takes less than 3 minutes.</p>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 p-1 bg-surface-100 rounded-xl mb-6">
        <button
          onClick={() => setTab('create')}
          className={cn(
            'flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all',
            tab === 'create' ? 'bg-white text-surface-900 shadow-sm' : 'text-surface-500 hover:text-surface-700',
          )}
        >
          <Home className="w-4 h-4" /> Create family
        </button>
        <button
          onClick={() => setTab('join')}
          className={cn(
            'flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all',
            tab === 'join' ? 'bg-white text-surface-900 shadow-sm' : 'text-surface-500 hover:text-surface-700',
          )}
        >
          <UserPlus className="w-4 h-4" /> Join a family
        </button>
      </div>

      {tab === 'create' ? <CreateFamilyForm /> : <JoinFamilyForm />}

      <div className="mt-6 text-center">
        <p className="text-sm text-surface-500">
          Already have an account?{' '}
          <Link to="/login" className="text-brand-600 font-medium hover:text-brand-700">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
