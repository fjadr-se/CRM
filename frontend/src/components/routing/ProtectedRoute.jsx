import { Navigate, useLocation } from 'react-router-dom'

export default function ProtectedRoute({ user, loading, children }) {
  const location = useLocation()

  if (loading) {
    return <div className="loading">Loading…</div>
  }

  if (!user) {
    return <Navigate to="/" replace state={{ from: location }} />
  }

  return children
}
