import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import Button from '../../components/Button/Button'
import ThemeToggle from '../../components/ThemeToggle/ThemeToggle'
import building from '../../assets/icons/building.svg'
import styles from './Login.module.css'

function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [loginName, setLoginName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(loginName, password)
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.themeSlot}>
        <ThemeToggle />
      </div>
      <div className={styles.card}>
        <div className={styles.brand}>
          <div className={styles.logo}>
            <img src={building} alt="" width="20" height="20" />
          </div>
          <h1 className={styles.title}>Smart Building</h1>
        </div>
        <p className={styles.hint}>
          Zaloguj się, aby sprawdzić warunki w domu lub zarządzać budynkiem.
        </p>

        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.field}>
            Login
            <input
              value={loginName}
              onChange={(e) => setLoginName(e.target.value)}
              autoComplete="username"
              required
            />
          </label>
          <label className={styles.field}>
            Hasło
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          <Button type="submit" disabled={busy}>
            {busy ? 'Logowanie…' : 'Zaloguj się'}
          </Button>
        </form>

        <p className={styles.demo}>
          Konta demo: admin / admin123, dziecko / dziecko123, gosc / gosc123
        </p>
      </div>
    </div>
  )
}

export default Login