import { Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from './components/auth/LoginPage'
import Shell from './components/layout/Shell'
import ProtectedRoute from './components/routing/ProtectedRoute'
import useAuth from './hooks/useAuth'
import ClientsPage from './pages/ClientsPage'
import ChatPage from './pages/ChatPage'
import DashboardPage from './pages/DashboardPage'
import FilesPage from './pages/FilesPage'
import InvoicesPage from './pages/InvoicesPage'
import JobsPage from './pages/JobsPage'
import ProfilePage from './pages/ProfilePage'
import ProjectsPage from './pages/ProjectsPage'
import TimeLogPage from './pages/TimeLogPage'

export default function App() {
  const {
    user,
    authLoading,
    actionLoading,
    login,
    register,
    logout,
    updateProfile
  } = useAuth()

  const renderShell = (title, subtitle, content) => (
    <Shell user={user} onLogout={logout} title={title} subtitle={subtitle}>
      {content}
    </Shell>
  )

  return (
    <Routes>
      <Route
        path="/"
        element={
          authLoading ? <div className="loading">Loading…</div> : user ? <Navigate to="/dashboard" replace /> : <LoginPage onLogin={login} onRegister={register} loading={actionLoading} />
        }
      />

      <Route path="/dashboard" element={<ProtectedRoute user={user} loading={authLoading}>{renderShell('Dashboard', 'Overview of your CRM', <DashboardPage user={user} />)}</ProtectedRoute>} />

      <Route path="/projects" element={<ProtectedRoute user={user} loading={authLoading}>{renderShell('Projects', 'Manage your projects', <ProjectsPage />)}</ProtectedRoute>} />

      <Route path="/clients" element={<ProtectedRoute user={user} loading={authLoading}>{renderShell('Clients', 'Manage relationships', <ClientsPage />)}</ProtectedRoute>} />

      <Route path="/timelog" element={<ProtectedRoute user={user} loading={authLoading}>{renderShell('Time log', 'Track project time', <TimeLogPage />)}</ProtectedRoute>} />

      <Route path="/invoices" element={<ProtectedRoute user={user} loading={authLoading}>{renderShell('Invoices', 'Manage billing', <InvoicesPage />)}</ProtectedRoute>} />

      <Route path="/jobs" element={<ProtectedRoute user={user} loading={authLoading}>{renderShell('Jobs', 'Automations, emails and CI/CD triggers', <JobsPage />)}</ProtectedRoute>} />

      <Route path="/chat" element={<ProtectedRoute user={user} loading={authLoading}>{renderShell('Chat', 'Workspace communication and bot summaries', <ChatPage user={user} />)}</ProtectedRoute>} />

      <Route path="/files" element={<ProtectedRoute user={user} loading={authLoading}>{renderShell('Files', 'Secure file storage for CRM assets', <FilesPage />)}</ProtectedRoute>} />

      <Route path="/profile" element={<ProtectedRoute user={user} loading={authLoading}>{renderShell('Profile', 'Manage your account', <ProfilePage user={user} onProfileUpdate={updateProfile} />)}</ProtectedRoute>} />

      <Route path="*" element={<Navigate to={user ? '/dashboard' : '/'} replace />} />
    </Routes>
  )
}
