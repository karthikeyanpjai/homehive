import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/context/authStore'
import AppLayout from '@/components/layout/AppLayout'
import AuthLayout from '@/components/layout/AuthLayout'

// Pages
import LoginPage from '@/pages/LoginPage'
import RegisterPage from '@/pages/RegisterPage'
import OnboardingPage from '@/pages/OnboardingPage'
import DashboardPage from '@/pages/DashboardPage'
import TasksPage from '@/pages/TasksPage'
import GroceryPage from '@/pages/GroceryPage'
import BudgetPage from '@/pages/BudgetPage'
import EventsPage from '@/pages/EventsPage'
import ChatPage from '@/pages/ChatPage'
import GalleryPage from '@/pages/GalleryPage'
import HealthPage from '@/pages/HealthPage'
import VaultPage from '@/pages/VaultPage'
import ContactsPage from '@/pages/ContactsPage'
import ChoresPage from '@/pages/ChoresPage'
import MealsPage from '@/pages/MealsPage'
import GoalsPage from '@/pages/GoalsPage'
import NotificationsPage from '@/pages/NotificationsPage'
import EarningsPage from '@/pages/EarningsPage'
import ProfilePage from '@/pages/ProfilePage'
import NotFoundPage from '@/pages/NotFoundPage'

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuthStore()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return children
}

function PublicRoute({ children }) {
  const { isAuthenticated } = useAuthStore()
  if (isAuthenticated) return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
        <Route path="/onboarding" element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>} />
        <Route path="/join/:inviteCode" element={<PublicRoute><RegisterPage isJoining /></PublicRoute>} />
      </Route>

      {/* Protected */}
      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard"      element={<DashboardPage />} />
        <Route path="/tasks"          element={<TasksPage />} />
        <Route path="/grocery"        element={<GroceryPage />} />
        <Route path="/budget"         element={<BudgetPage />} />
        <Route path="/earnings"       element={<EarningsPage />} />
        <Route path="/events"         element={<EventsPage />} />
        <Route path="/chat"           element={<ChatPage />} />
        <Route path="/chat/:roomId"   element={<ChatPage />} />
        <Route path="/gallery"        element={<GalleryPage />} />
        <Route path="/health"         element={<HealthPage />} />
        <Route path="/vault"          element={<VaultPage />} />
        <Route path="/contacts"       element={<ContactsPage />} />
        <Route path="/chores"         element={<ChoresPage />} />
        <Route path="/meals"          element={<MealsPage />} />
        <Route path="/goals"          element={<GoalsPage />} />
        <Route path="/notifications"  element={<NotificationsPage />} />
        <Route path="/profile"        element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
