import { useEffect } from 'react'
import { createBrowserRouter, RouterProvider, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { useAuth } from './auth/useAuth'
import { RoomsProvider } from './data/RoomsContext'
import { useRooms } from './data/useRooms'
import ProtectedRoute from './auth/ProtectedRoute'
import AlertsPanel from './components/AlertsPanel/AlertsPanel'
import Login from './pages/Login/Login'
import Dashboard from './pages/Dashboard/Dashboard'
import Settings from './pages/Settings/Settings'
import Household from './pages/Household/Household'

const PAGE_TITLES = { '/': 'Panel', '/household': 'Użytkownicy', '/settings': 'Ustawienia', '/login': 'Logowanie' }

// Osobny komponent, bo potrzebuje useAuth() i useLocation(), a App stoi nad ich providerami.
// Panel alertów jest tu raz, obok tras: dostępny z każdego ekranu zalogowanego użytkownika,
// a niewidoczny na ekranie logowania. Otwiera go dzwonek w nagłówku (Header).
function AppRoutes() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const { rooms } = useRooms()
  const alertCount = rooms.filter((room) => room.status !== 'ok').length

  // "(4) Panel – Smart Building": liczba alertów jest widoczna także z innej karty przeglądarki
  useEffect(() => {
    const page = PAGE_TITLES[pathname]
    document.title = `${alertCount > 0 ? `(${alertCount}) ` : ''}${page ? `${page} – ` : ''}Smart Building`
  }, [alertCount, pathname])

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
      {user && pathname !== '/login' && <AlertsPanel />}
    </>
  )
}

function Root() {
  return (
    <AuthProvider>
      <RoomsProvider>
        <AppRoutes />
      </RoomsProvider>
    </AuthProvider>
  )
}

// Router z createBrowserRouter, a nie <BrowserRouter>, bo tylko on obsługuje useBlocker
// (UnsavedGuard). Same trasy zostają w <Routes> wyżej.
const router = createBrowserRouter([{ path: '*', element: <Root /> }])

function App() {
  return <RouterProvider router={router} />
}

export default App
