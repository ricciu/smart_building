import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.js'
import { getBuildingName, setBuildingName } from '../data/building.js'
import { FLOORS } from '../data/roomInfo.js'

const router = Router()

router.use(authenticate)

router.get('/', (req, res) => {
  res.json({ name: getBuildingName(), floors: FLOORS })
})

router.patch('/name', requireRole('admin'), async (req, res) => {
  const name = String(req.body?.name ?? '').trim()
  if (name.length < 1 || name.length > 40) {
    return res.status(400).json({ message: 'Nazwa budynku musi mieć od 1 do 40 znaków' })
  }
  await setBuildingName(name)
  res.json({ name: getBuildingName() })
})

export default router
