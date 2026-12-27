import { useEffect, useState } from 'react'
import { api, getToken, setToken, clearToken } from '../api/client'
import { AuthContext } from './useAuth'

const RETRY_MS = 10000

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // jeśli nie ma zapisanego tokenu, nie ma czego sprawdzać – od razu kończymy ładowanie
  const [loading, setLoading] = useState(() => Boolean(getToken()))

  // Token jest, ale nie udało się go sprawdzić (awaria): treść błędu do pokazania użytkownikowi.
  const [sessionError, setSessionError] = useState('')
  const [attempt, setAttempt] = useState(0)

  // Po odświeżeniu strony sprawdź, czy zapisany token jest jeszcze ważny. Kasuje go tylko
  // odpowiedź 401; brak połączenia albo błąd serwera nic o tokenie nie mówi, więc próbujemy dalej.
  useEffect(() => {
    const token = getToken()
    if (!token) return
    let cancelled = false
    let timer
    // w międzyczasie ktoś mógł się wylogować albo zalogować na nowo
    const outdated = () => cancelled || getToken() !== token
    api
      .me()
      .then((data) => {
        if (outdated()) return
        setUser(data)
        setSessionError('')
      })
      .catch((err) => {
        if (outdated()) return
        if (err.status === 401) {
          clearToken()
          setSessionError('')
          return
        }
        setSessionError(err.message)
        timer = setTimeout(() => setAttempt((n) => n + 1), RETRY_MS)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [attempt])

  const retrySession = () => setAttempt((n) => n + 1)

  async function login(loginName, password) {
    const data = await api.login(loginName, password)
    setToken(data.token)
    setUser(data.user)
    setSessionError('')
  }

  function logout() {
    clearToken()
    setUser(null)
    setSessionError('')
  }

  return (
    <AuthContext.Provider value={{ user, loading, sessionError, retrySession, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
