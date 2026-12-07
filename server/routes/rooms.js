import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.js'
import { getBuilding, patchRoom, resetBuilding } from '../services/buildingApi.js'
import { getStatus } from '../utils/alerts.js'

const router = Router()
const ALL_DEVICES = ['light', 'blinds', 'heating', 'ac', 'window']
const names = {}

const toId = (apiId) => Number(String(apiId).replace('room', ''))

function toRoom(api) {
  const id = toId(api.room_id)
  const room = {
    id,
    name: names[id] ?? `Pokój ${id}`,
    floor: id <= 5 ? 'Parter' : '1. piętro',
    temperature: Number(api.temperature).toFixed(1),
    setpoint: String(api.temperature_setpoint),
    humidity: String(api.humidity),
    devices: {
      light: api.light.on,
      blinds: api.blinds.position > 0,
      heating: api.radiator.on,
      ac: api.air_conditioning.on,
      window: api.window.position > 0,
    },
  }
  room.status = getStatus(room)
  return room
}

// Nasza zmiana -> ciało PATCH dla API
function toPatchBody(changes, setpoint) {
  const body = {}
  if ('light' in changes) body.light = { on: changes.light }
  if ('blinds' in changes) body.blinds = { position: changes.blinds ? 100 : 0 }
  if ('heating' in changes) body.radiator = { on: changes.heating }
  if ('ac' in changes) body.air_conditioning = { on: changes.ac }
  if ('window' in changes) body.window = { position: changes.window ? 100 : 0 }
  if (setpoint !== undefined) body.temperature_setpoint = setpoint
  return body
}

async function loadRooms() {
  const data = await getBuilding()
  return data.rooms.map(toRoom)
}

function allowedDevices(user, roomId) {
  if (user.rooms === 'all') return ALL_DEVICES
  const entry = user.rooms.find((r) => r.roomId === roomId)
  return entry ? entry.devices : null
}

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res)
  } catch (err) {
    console.error(err)
    res.status(502).json({ message: `API budynku jest niedostępne: ${err.message}` })
  }
}

router.use(authenticate)
router.get('/outside', handle(async (req, res) => {
  const { outside } = await getBuilding()
  res.json({ temperature: outside.temperature, humidity: outside.humidity })
}))
router.get('/', handle(async (req, res) => {
  const rooms = await loadRooms()
  const visible = rooms.flatMap((room) => {
    const devices = allowedDevices(req.user, room.id)
    return devices === null ? [] : [{ ...room, canControl: devices }]
  })
  res.json(visible)
}))

router.patch('/:id', handle(async (req, res) => {
  const rooms = await loadRooms()
  const room = rooms.find((r) => r.id === Number(req.params.id))
  if (!room) return res.status(404).json({ message: 'Nie ma takiego pomieszczenia' })

  const allowed = allowedDevices(req.user, room.id)
  if (allowed === null) {
    return res.status(403).json({ message: 'Brak dostępu do pomieszczenia' })
  }

  const { setpoint, devices } = req.body
  const changes = {}
  for (const key of ALL_DEVICES) {
    if (devices && typeof devices[key] === 'boolean' && devices[key] !== room.devices[key]) {
      changes[key] = devices[key]
    }
  }
  const forbidden = Object.keys(changes).filter((key) => !allowed.includes(key))

  let newSetpoint
  if (setpoint !== undefined) {
    const value = Number(setpoint)
    if (!Number.isInteger(value) || value < 16 || value > 28) {
      return res.status(400).json({ message: 'Temperatura zadana musi być z zakresu 16–28' })
    }
    if (String(value) !== room.setpoint) {
      if (!allowed.includes('heating')) forbidden.push('setpoint')
      newSetpoint = value
    }
  }

  if (forbidden.length > 0) {
    return res.status(403).json({ message: `Brak uprawnień do: ${forbidden.join(', ')}` })
  }

  const body = toPatchBody(changes, newSetpoint)
  if (Object.keys(body).length === 0) {
    return res.json({ ...room, canControl: allowed })
  }

  const result = await patchRoom(`room${room.id}`, body)
  res.json({ ...toRoom(result.room), canControl: allowed })
}))

router.patch('/:id/name', requireRole('admin'), handle(async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1 || id > 10) {
    return res.status(404).json({ message: 'Nie ma takiego pomieszczenia' })
  }
  const name = String(req.body.name || '').trim()
  if (name.length < 1 || name.length > 30) {
    return res.status(400).json({ message: 'Nazwa musi mieć od 1 do 30 znaków' })
  }

  names[id] = name
  const room = (await loadRooms()).find((r) => r.id === id)
  res.json({ ...room, canControl: ALL_DEVICES })
}))

router.post('/reset', requireRole('admin'), handle(async (req, res) => {
  await resetBuilding()
  res.json({ ok: true })
}))

export default router