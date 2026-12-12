import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.js'
import { building } from '../data/building.js'

const router = Router()

router.use(authenticate)

router.get('/', (req, res) => {
  res.json({ name: building.name })
})

router.patch('/name', requireRole('admin'), (req, res) => {
  const name = String(req.body?.name ?? '').trim()
  if (name.length < 1 || name.length > 40) {
    return res.status(400).json({ message: 'Nazwa budynku musi mieć od 1 do 40 znaków' })
  }
  building.name = name
  res.json({ name: building.name })
})

export default router
