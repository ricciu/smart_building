import { Navigate } from 'react-router-dom'
import Button from '../components/Button/Button'
import { useAuth } from './useAuth'
import styles from './ProtectedRoute.module.css'

function ProtectedRoute({ children, role }) {
  const { user, loading, sessionError, retrySession, logout } = useAuth()

  if (loading) return <p style={{ padding: 24 }}>Ładowanie…</p>
  // awaria przy odświeżeniu strony: użytkownik nadal jest zalogowany, więc nie odsyłamy do logowania
  if (!user && sessionError) {
    return (
      <main className={styles.offline}>
        <div role="alert">
          <h1 className={styles.title}>Nie udało się wczytać aplikacji</h1>
          <p>{sessionError}. Próbujemy ponownie co 10 sekund, nie musisz logować się jeszcze raz.</p>
        </div>
        <div className={styles.actions}>
          <Button onClick={retrySession}>Spróbuj teraz</Button>
          <Button variant="neutral" onClick={logout}>
            Wyloguj
          </Button>
        </div>
      </main>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  if (role && user.role !== role) return <Navigate to="/" replace />

  return children
}

export default ProtectedRoute