import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { getUsers, saveUsers } from '../data/users.js'
import { authenticate } from '../middleware/auth.js'
const router = Router()

router.post('/login', (req, res) => {
  const { login, password } = req.body ?? {}
  // jak przy tworzeniu konta: wielkość liter w loginie nie ma znaczenia
  const wanted = String(login || '').toLowerCase()
  const user = getUsers().find((u) => u.login.toLowerCase() === wanted)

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

// Zmiana własnego hasła. Złe obecne hasło to 400, a nie 401: 401 oznacza dla klienta koniec sesji.
router.post('/password', authenticate, async (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {}
  if (!bcrypt.compareSync(String(currentPassword || ''), req.user.passwordHash)) {
    return res.status(400).json({ message: 'Obecne hasło jest nieprawidłowe' })
  }
  if (typeof newPassword !== 'string' || newPassword.length < 6) {
    return res.status(400).json({ message: 'Hasło musi mieć co najmniej 6 znaków' })
  }

  const passwordHash = bcrypt.hashSync(newPassword, 10)
  await saveUsers(getUsers().map((u) => (u.id === req.user.id ? { ...u, passwordHash } : u)))
  res.json({ ok: true })
})

export default router