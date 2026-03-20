import { Outlet } from 'react-router-dom'
import { Home } from 'lucide-react'

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex">
      {/* Left panel - brand */}
      <div className="hidden lg:flex lg:w-5/12 xl:w-1/2 relative bg-gradient-to-br from-surface-900 via-surface-800 to-surface-900 flex-col justify-between p-12 overflow-hidden">
        {/* Honeycomb pattern */}
        <div
          className="absolute inset-0 opacity-10"
          style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='52' viewBox='0 0 60 52' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M30 2L58 18v16L30 50 2 34V18z' fill='none' stroke='%23f59e0b' stroke-width='1'/%3E%3C/svg%3E\")" }}
        />
        {/* Warm gradient orb */}
        <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-brand-400/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-amber-300/10 blur-3xl pointer-events-none" />

        {/* Logo */}
        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-brand flex items-center justify-center shadow-lg">
            <Home className="w-5 h-5 text-white" />
          </div>
          <span className="font-serif text-2xl text-white">HomeHive</span>
        </div>

        {/* Tagline */}
        <div className="relative">
          <h1 className="font-serif text-4xl text-white leading-tight mb-4">
            Every task.<br />
            Every memory.<br />
            <em className="text-brand-400 not-italic">Every family.</em>
          </h1>
          <p className="text-surface-300 text-base leading-relaxed max-w-sm">
            The all-in-one family hub — tasks, grocery, budget, events, chat, and photos. Peaceful minds, nothing missed.
          </p>

          <div className="mt-8 space-y-3">
            {[
              'Family task tracker with live status',
              'Shared grocery & expense tracking',
              'Private & group family chat',
              'Photo gallery & shared albums',
              'Events, potlucks & vacation planner',
            ].map((f) => (
              <div key={f} className="flex items-center gap-2.5 text-surface-300 text-sm">
                <div className="w-1.5 h-1.5 rounded-full bg-brand-400 flex-shrink-0" />
                {f}
              </div>
            ))}
          </div>
        </div>

        {/* Footer quote */}
        <p className="relative text-surface-500 text-xs">
          "The hive where families thrive." 🐝
        </p>
      </div>

      {/* Right panel - form */}
      <div className="flex-1 flex items-center justify-center p-6 bg-surface-50 overflow-y-auto">
        <div className="w-full max-w-md animate-fade-up">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-xl bg-gradient-brand flex items-center justify-center">
              <Home className="w-4 h-4 text-white" />
            </div>
            <span className="font-serif text-xl text-surface-900">HomeHive</span>
          </div>
          <Outlet />
        </div>
      </div>
    </div>
  )
}
