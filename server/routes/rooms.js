import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.js'
import { rooms as initialRooms } from '../data/rooms.js'
import { getStatus } from '../utils/alerts.js'

const router = Router()
const ALL_DEVICES = ['light', 'blinds', 'heating', 'ac', 'window']
const rooms = initialRooms.map((room) => ({ ...room, status: getStatus(room) }))

function allowedDevices(user, roomId) {
  if (user.rooms === 'all') return ALL_DEVICES
  const entry = user.rooms.find((r) => r.roomId === roomId)
  return entry ? entry.devices : null
}

router.use(authenticate)

router.get('/', (req, res) => {
  const visible = rooms.flatMap((room) => {
    const devices = allowedDevices(req.user, room.id)
    return devices === null ? [] : [{ ...room, canControl: devices }]
  })
  res.json(visible)
})

router.patch('/:id', (req, res) => {
  const room = rooms.find((r) => r.id === Number(req.params.id))
  if (!room) return res.status(404).json({ message: 'Nie ma takiego pomieszczenia' })

  const allowed = allowedDevices(req.user, room.id)
  if (allowed === null) {
    return res.status(403).json({ message: 'Brak dostępu do pomieszczenia' })
  }

  const { setpoint, devices } = req.body
  const changed = ALL_DEVICES.filter(
    (key) => devices && typeof devices[key] === 'boolean' && devices[key] !== room.devices[key]
  )
  const forbidden = changed.filter((key) => !allowed.includes(key))

  if (setpoint !== undefined) {
    const value = Number(setpoint)
    if (!Number.isInteger(value) || value < 16 || value > 28) {
      return res.status(400).json({ message: 'Temperatura zadana musi być z zakresu 16–28' })
    }
    if (String(value) !== room.setpoint && !allowed.includes('heating')) forbidden.push('setpoint')
  }

  if (forbidden.length > 0) {
    return res.status(403).json({ message: `Brak uprawnień do: ${forbidden.join(', ')}` })
  }

  for (const key of changed) room.devices[key] = devices[key]
  if (setpoint !== undefined) room.setpoint = String(Number(setpoint))
  room.status = getStatus(room)

  res.json({ ...room, canControl: allowed })
})
router.patch('/:id/name', requireRole('admin'), (req, res) => {
  const room = rooms.find((r) => r.id === Number(req.params.id))
  if (!room) return res.status(404).json({ message: 'Nie ma takiego pomieszczenia' })

  const name = String(req.body.name || '').trim()
  if (name.length < 1 || name.length > 30) {
    return res.status(400).json({ message: 'Nazwa musi mieć od 1 do 30 znaków' })
  }

  room.name = name
  res.json({ ...room, canControl: ALL_DEVICES })
})
export default router