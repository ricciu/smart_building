import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.js'
import { getBuildingName, setBuildingName } from '../data/building.js'
import { FLOORS } from '../data/roomInfo.js'
import { clearStored } from '../data/store.js'
import { hasDefaultAccounts } from '../data/users.js'
import { resetBuilding } from '../services/buildingApi.js'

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

// Stan jak przy pierwszym uruchomieniu: urządzenia, konta, nazwa budynku oraz nazwy, opisy i piętra
// pomieszczeń. Najpierw API budynku: gdy nie odpowiada, żadne ustawienia nie giną.
router.post('/factory-reset', requireRole('admin'), async (req, res) => {
  if (!hasDefaultAccounts()) {
    return res.status(400).json({
      message:
        'Po resecie nikt nie mógłby się zalogować. Ustaw najpierw na serwerze ADMIN_PASSWORD (min. 8 znaków)',
    })
  }
  try {
    await resetBuilding()
  } catch (err) {
    console.error(err)
    return res.status(502).json({ message: `API budynku jest niedostępne: ${err.message}` })
  }
  await clearStored({ sessionsFrom: Math.floor(Date.now() / 1000) })
  res.json({ ok: true })
})

export default router
