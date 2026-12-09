import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { RoomsProvider } from './data/RoomsContext'
import ProtectedRoute from './auth/ProtectedRoute'
import Login from './pages/Login/Login'
import Dashboard from './pages/Dashboard/Dashboard'
import Settings from './pages/Settings/Settings'
import Household from './pages/Household/Household'
import Alerts from './pages/Alerts/Alerts'
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <RoomsProvider>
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
            <Route
              path="/alerts"
              element={
                <ProtectedRoute>
                  <Alerts />
                </ProtectedRoute>
              }
            />
          </Routes>
        </RoomsProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
