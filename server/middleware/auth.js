import jwt from 'jsonwebtoken'
import { getSessionsFrom, getUsers } from '../data/users.js'
export function authenticate(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null

  if (!token) return res.status(401).json({ message: 'Brak tokenu' })

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    if (payload.iat < getSessionsFrom()) {
      return res.status(401).json({ message: 'Token nieprawidłowy lub wygasł' })
    }
    const user = getUsers().find((u) => u.id === payload.id)
    if (!user || user.blocked) return res.status(401).json({ message: 'Nieznany użytkownik' })    
    req.user = user
    next()
  } catch {
    res.status(401).json({ message: 'Token nieprawidłowy lub wygasł' })
  }
}

export const requireRole = (role) => (req, res, next) =>
  req.user.role === role ? next() : res.status(403).json({ message: 'Brak uprawnień' })