// ── OnboardingPage ────────────────────────────────────────
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, ChevronRight, Home } from 'lucide-react'
import { useAuthStore } from '@/context/authStore'
import { Button, Input, Select } from '@/components/ui'
import { cn } from '@/utils/helpers'
import { familyService } from '@/services/apiServices'
import toast from 'react-hot-toast'

const STEPS = ['Family name', 'Add members', 'Choose features', 'You\'re ready!']
const MODULES = [
  { id:'tasks',   icon:'✅', name:'Task tracker',     desc:'Daily tasks for every member' },
  { id:'grocery', icon:'🛒', name:'Grocery tracker',  desc:'Weekly lists and spend tracking' },
  { id:'budget',  icon:'💰', name:'Budget & finance', desc:'Bills, loans, investments' },
  { id:'events',  icon:'🎉', name:'Events & potluck', desc:'Plan family gatherings' },
  { id:'chat',    icon:'💬', name:'Family chat',       desc:'Group and private messaging' },
  { id:'gallery', icon:'📸', name:'Photo gallery',    desc:'Shared albums and memories' },
]

export default function OnboardingPage() {
  const [step, setStep] = useState(0)
  const [familyName, setFamilyName] = useState('')
  const [selectedModules, setSelectedModules] = useState(new Set(MODULES.map(m => m.id)))
  const navigate = useNavigate()
  const { user, family } = useAuthStore()

  function toggleModule(id) {
    setSelectedModules(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function handleNext() {
    if (step === 0 && familyName) {
      try { await familyService.update({ name: familyName }) } catch {}
    }
    if (step < STEPS.length - 1) setStep(s => s + 1)
    else navigate('/dashboard')
  }

  return (
    <div className="min-h-screen bg-surface-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Steps */}
        <div className="flex items-center justify-center gap-0 mb-8">
          {STEPS.map((s, i) => (
            <div key={i} className="flex items-center">
              <div className={cn('w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-all', i < step ? 'bg-green-500 text-white' : i === step ? 'bg-brand-500 text-white' : 'bg-surface-200 text-surface-400')}>
                {i < step ? <Check className="w-4 h-4" /> : i + 1}
              </div>
              {i < STEPS.length - 1 && <div className={cn('w-12 h-0.5', i < step ? 'bg-green-400' : 'bg-surface-200')} />}
            </div>
          ))}
        </div>

        <div className="card p-8">
          <div className="mb-6 text-center">
            <div className="w-12 h-12 bg-brand-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Home className="w-6 h-6 text-brand-600" />
            </div>
            <h2 className="font-serif text-2xl text-surface-900 mb-1">{STEPS[step]}</h2>
            <p className="text-sm text-surface-500">Step {step + 1} of {STEPS.length}</p>
          </div>

          {step === 0 && (
            <div className="space-y-4">
              <Input label="Family name" placeholder="e.g. The Johnson Family" value={familyName} onChange={e => setFamilyName(e.target.value)} />
              <div className="p-4 bg-brand-50 rounded-xl text-center">
                <p className="text-lg font-serif text-surface-900">{familyName || 'Your Family'}</p>
                <p className="text-xs text-surface-400 mt-0.5">homehive.app/join/{family?.inviteCode}</p>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="text-center py-4">
              <p className="text-sm text-surface-600 mb-4">You can invite family members after setup using your invite link in Profile settings.</p>
              <div className="p-3 bg-surface-50 rounded-xl font-mono text-xs text-surface-500 break-all">
                homehive.app/join/{family?.inviteCode}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-2 gap-3">
              {MODULES.map(m => (
                <button
                  key={m.id}
                  onClick={() => toggleModule(m.id)}
                  className={cn('p-3 rounded-xl border-2 text-left transition-all', selectedModules.has(m.id) ? 'border-brand-400 bg-brand-50' : 'border-surface-200 hover:border-surface-300')}
                >
                  <div className="text-xl mb-1">{m.icon}</div>
                  <p className="text-sm font-semibold text-surface-900">{m.name}</p>
                  <p className="text-xs text-surface-500">{m.desc}</p>
                  {selectedModules.has(m.id) && <div className="mt-1.5 w-4 h-4 rounded-full bg-brand-500 flex items-center justify-center"><Check className="w-2.5 h-2.5 text-white" /></div>}
                </button>
              ))}
            </div>
          )}

          {step === 3 && (
            <div className="text-center py-4">
              <div className="text-5xl mb-4 animate-bounce-soft">🐝</div>
              <h3 className="font-serif text-2xl text-surface-900 mb-2">Welcome to <span className="text-brand-600 italic">HomeHive</span>!</h3>
              <p className="text-sm text-surface-500">Your family hive is ready. Start by adding your first tasks or inviting your family.</p>
              <div className="grid grid-cols-3 gap-3 mt-5">
                {[{ v: selectedModules.size, l: 'Features' }, { v: 1, l: 'Members' }, { v: family?.inviteCode ? 1 : 0, l: 'Invite ready' }].map(s => (
                  <div key={s.l} className="p-3 bg-surface-50 rounded-xl text-center">
                    <p className="text-xl font-bold text-surface-900">{s.v}</p>
                    <p className="text-xs text-surface-400">{s.l}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 mt-6">
            {step > 0 && step < 3 && (
              <Button variant="secondary" onClick={() => setStep(s => s - 1)} className="flex-1">← Back</Button>
            )}
            <Button variant="primary" onClick={handleNext} className="flex-1">
              {step === STEPS.length - 1 ? 'Go to dashboard 🐝' : <>Continue <ChevronRight className="w-4 h-4" /></>}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
