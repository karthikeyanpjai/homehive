import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Button, Input } from '@/components/ui'
import { authService } from '@/services/apiServices'
import { useAuthStore } from '@/context/authStore'
import { getApiError } from '@/utils/helpers'

const schema = z.object({
  email:    z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
})

export default function LoginPage() {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const [showPass, setShowPass] = useState(false)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
  })

  async function onSubmit(values) {
    try {
      const { data } = await authService.login(values)
      setAuth(data)
      toast.success(`Welcome back, ${data.user.firstName}! 🐝`)
      navigate('/dashboard')
    } catch (err) {
      toast.error(getApiError(err))
    }
  }

  return (
    <div>
      <div className="mb-8">
        <h2 className="font-serif text-3xl text-surface-900 mb-1">Welcome back</h2>
        <p className="text-surface-500 text-sm">Sign in to your family hive</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Email address"
          type="email"
          placeholder="you@family.com"
          icon={Mail}
          error={errors.email?.message}
          {...register('email')}
        />
        <div className="space-y-1">
          <Input
            label="Password"
            type={showPass ? 'text' : 'password'}
            placeholder="••••••••"
            icon={Lock}
            error={errors.password?.message}
            {...register('password')}
          />
          <div className="flex justify-end">
            <Link to="/forgot-password" className="text-xs text-brand-600 hover:text-brand-700 font-medium">
              Forgot password?
            </Link>
          </div>
        </div>

        <Button type="submit" variant="primary" size="xl" className="w-full mt-2" loading={isSubmitting}>
          Sign in
        </Button>
      </form>

      <div className="mt-6 text-center">
        <p className="text-sm text-surface-500">
          Don't have an account?{' '}
          <Link to="/register" className="text-brand-600 font-medium hover:text-brand-700">
            Create your family hive →
          </Link>
        </p>
      </div>

      {/* Demo credentials */}
      <div className="mt-6 p-4 bg-brand-50 rounded-xl border border-brand-200">
        <p className="text-xs font-semibold text-brand-800 mb-2">Demo credentials</p>
        <div className="space-y-1 text-xs text-brand-700 font-mono">
          <p>dad@johnson.com / homehive123</p>
          <p>mom@johnson.com / homehive123</p>
          <p>emma@johnson.com / homehive123</p>
        </div>
      </div>
    </div>
  )
}
