import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { users } from '../data/users.js'
import { authenticate } from '../middleware/auth.js'
const router = Router()

router.post('/login', (req, res) => {
  const { login, password } = req.body ?? {}
  const user = users.find((u) => u.login === login)

  if (!user || !bcrypt.compareSync(String(password || ''), user.passwordHash)) {
    return res.status(401).json({ message: 'Nieprawidłowy login lub hasło' })
  }
  if (user.blocked) {
    return res.status(403).json({ message: 'To konto zostało zablokowane' })
  }

  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: '8h',
  })

  res.json({
    token,
    user: {
      id: user.id,
      login: user.login,
      displayName: user.displayName,
      role: user.role,
      rooms: user.rooms,
    },
  })
})
router.get('/me', authenticate, (req, res) => {
  const { passwordHash, ...safeUser } = req.user
  res.json(safeUser)
})
export default router