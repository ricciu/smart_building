import { useEffect, useState } from 'react'
import { api, getToken, setToken, clearToken, setUnauthorizedHandler } from '../api/client'
import { IDLE_MESSAGE, isIdle, markActivity, useIdleLogout } from './idle'
import { AuthContext } from './useAuth'

const RETRY_MS = 10000
const EXPIRED_MESSAGE =
  'Sesja wygasła albo administrator zablokował konto. Zaloguj się ponownie.'

// strona otwarta po ponad 30 minutach przerwy: zapisana sesja już się nie liczy
const idleOnLoad = Boolean(getToken()) && isIdle()
if (idleOnLoad) clearToken()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // jeśli nie ma zapisanego tokenu, nie ma czego sprawdzać – od razu kończymy ładowanie
  const [loading, setLoading] = useState(() => Boolean(getToken()))

  // Token jest, ale nie udało się go sprawdzić (awaria): treść błędu do pokazania użytkownikowi.
  const [sessionError, setSessionError] = useState('')
  const [attempt, setAttempt] = useState(0)
  // dlaczego użytkownik widzi ekran logowania, choć sam się nie wylogował
  const [logoutReason, setLogoutReason] = useState(idleOnLoad ? IDLE_MESSAGE : '')

  // przed sprawdzeniem tokenu poniżej, które też może dostać 401
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearToken()
      setUser(null)
      setSessionError('')
      setLogoutReason(EXPIRED_MESSAGE)
    })
    return () => setUnauthorizedHandler(() => {})
  }, [])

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
        if (outdated()) return // także po 401: handler wyżej skasował już token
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
    markActivity()
    setToken(data.token)
    setLogoutReason('')
    setUser(data.user)
    setSessionError('')
  }

  function logout() {
    clearToken()
    setUser(null)
    setSessionError('')
  }

  // wylogowanie, którego powód widać potem na ekranie logowania
  function endSession(reason) {
    logout()
    setLogoutReason(reason)
  }

  useIdleLogout(user !== null, () => endSession(IDLE_MESSAGE))

  return (
    <AuthContext.Provider
      value={{ user, loading, sessionError, retrySession, logoutReason, login, logout, endSession }}
    >
      {children}
    </AuthContext.Provider>
  )
}
