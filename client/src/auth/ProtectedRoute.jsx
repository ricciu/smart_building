import { Navigate } from 'react-router-dom'
import { useAuth } from './useAuth'

function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth()

  if (loading) return <p style={{ padding: 24 }}>Ładowanie…</p>
  if (!user) return <Navigate to="/login" replace />
  if (role && user.role !== role) return <Navigate to="/" replace />

  return children
}

export default ProtectedRoute