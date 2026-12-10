import { useRef } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { useAuth } from './auth/useAuth'
import { RoomsProvider } from './data/RoomsContext'
import ProtectedRoute from './auth/ProtectedRoute'
import AlertsButton from './components/AlertsButton/AlertsButton'
import AlertsPanel from './components/AlertsPanel/AlertsPanel'
import Login from './pages/Login/Login'
import Dashboard from './pages/Dashboard/Dashboard'
import Settings from './pages/Settings/Settings'
import Household from './pages/Household/Household'

// Osobny komponent, bo potrzebuje useAuth() i useLocation(), a App stoi nad ich providerami.
// Dzwonek i panel alertów są tu raz, obok tras: dostępne z każdego ekranu zalogowanego
// użytkownika, a niewidoczne na ekranie logowania (brak użytkownika albo trasa /login).
function AppRoutes() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const bellRef = useRef(null) // panel oddaje na niego focus po zamknięciu

  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute role="admin">
              <Settings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/household"
          element={
            <ProtectedRoute role="admin">
              <Household />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {user && pathname !== '/login' && (
        <>
          <AlertsButton ref={bellRef} />
          <AlertsPanel returnFocusRef={bellRef} />
        </>
      )}
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <RoomsProvider>
          <AppRoutes />
        </RoomsProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
