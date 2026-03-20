import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-surface-50">
      <div className="text-center max-w-sm">
        <div className="text-7xl mb-4 animate-bounce-soft">🐝</div>
        <h1 className="font-serif text-4xl text-surface-900 mb-2">404</h1>
        <p className="font-semibold text-surface-700 text-lg mb-1">Page not found</p>
        <p className="text-surface-400 text-sm mb-6">This page doesn't exist in the hive.</p>
        <Link to="/dashboard">
          <button className="btn btn-primary btn-lg">
            <Home className="w-4 h-4" /> Back to dashboard
          </button>
        </Link>
      </div>
    </div>
  )
}
