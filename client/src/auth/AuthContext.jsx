import { useEffect, useState } from 'react'
import { api, getToken, setToken, clearToken } from '../api/client'
import { AuthContext } from './useAuth'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // jeśli nie ma zapisanego tokenu, nie ma czego sprawdzać – od razu kończymy ładowanie
  const [loading, setLoading] = useState(() => Boolean(getToken()))

  // po odświeżeniu strony sprawdź, czy zapisany token jest jeszcze ważny
  useEffect(() => {
    if (!getToken()) return
    api
      .me()
      .then(setUser)
      .catch(() => clearToken())
      .finally(() => setLoading(false))
  }, [])

  async function login(loginName, password) {
    const data = await api.login(loginName, password)
    setToken(data.token)
    setUser(data.user)
  }

  function logout() {
    clearToken()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
