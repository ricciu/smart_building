import { useId, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import Button from '../../components/Button/Button'
import ThemeToggle from '../../components/ThemeToggle/ThemeToggle'
import building from '../../assets/icons/building.svg'
import styles from './Login.module.css'

function Login() {
  const { login, logoutReason } = useAuth()
  const navigate = useNavigate()
  const uid = useId()
  const [loginName, setLoginName] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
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
          Zaloguj się, aby sprawdzić warunki i sterować pomieszczeniami.
        </p>

        {logoutReason && (
          <p className={styles.notice} role="status">
            {logoutReason}
          </p>
        )}

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label htmlFor={`${uid}-login`}>Login</label>
            <input
              id={`${uid}-login`}
              value={loginName}
              onChange={(e) => setLoginName(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
            />
          </div>
          <div className={styles.field}>
            <label htmlFor={`${uid}-password`}>Hasło</label>
            <div className={styles.passwordWrap}>
              <input
                id={`${uid}-password`}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className={styles.reveal}
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Ukryj hasło' : 'Pokaż hasło'}
                onClick={() => setShowPassword((shown) => !shown)}
              >
                {showPassword ? 'Ukryj' : 'Pokaż'}
              </button>
            </div>
          </div>

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          <Button type="submit" disabled={busy}>
            {busy ? 'Logowanie…' : 'Zaloguj się'}
          </Button>
        </form>

        {/* Zamiast listy kont demo: pomoc dla osoby, która uruchamia system pierwszy raz albo
            zgubiła hasło. Nie ujawnia żadnych loginów ani haseł. */}
        <details className={styles.help}>
          <summary>Pierwsze logowanie albo nie pamiętasz hasła?</summary>
          <ul className={styles.helpList}>
            <li>
              <strong>Pierwsze uruchomienie:</strong> zaloguj się kontem administratora, które ustawiła
              osoba uruchamiająca system, i od razu zmień jego hasło w zakładce Użytkownicy.
            </li>
            <li>
              <strong>Nie pamiętasz hasła?</strong> Poproś administratora o ustawienie nowego (Użytkownicy →
              Edytuj konto).
            </li>
            <li>
              <strong>Nie masz konta?</strong> Administrator doda je w zakładce Użytkownicy → Dodaj użytkownika.
            </li>
          </ul>
        </details>
      </div>
    </div>
  )
}

export default Login
