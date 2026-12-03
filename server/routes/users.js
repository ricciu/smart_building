import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.js'
import { users } from '../data/users.js'

const router = Router()

router.get('/', authenticate, requireRole('admin'), (req, res) => {
  res.json(users.map(({ passwordHash, ...user }) => user))
})

export default router