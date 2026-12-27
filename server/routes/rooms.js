import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.js'
import { getBuilding, patchRoom, resetBuilding } from '../services/buildingApi.js'
import { FLOORS, getRoomInfo, setRoomInfo } from '../data/roomInfo.js'
import { StorageError } from '../data/store.js'
import { getStatus } from '../utils/alerts.js'

const router = Router()
const ALL_DEVICES = ['light', 'blinds', 'heating', 'ac', 'window']
// Poziomy (suwaki 0–100) i urządzenie, do którego sterowania potrzebne jest uprawnienie.
const LEVEL_DEVICE = { brightness: 'light', power: 'heating', blinds: 'blinds', window: 'window' }

const toId = (apiId) => Number(String(apiId).replace('room', ''))

function toRoom(api) {
  const id = toId(api.room_id)
  const room = {
    id,
    ...getRoomInfo(id), // name, description, floor
    temperature: Number(api.temperature).toFixed(1),
    setpoint: String(api.temperature_setpoint), // cel grzejnika
    acSetpoint: Number(api.air_conditioning.setpoint), // osobny cel klimatyzacji
    humidity: String(api.humidity),
    devices: {
      light: api.light.on,
      blinds: api.blinds.position > 0,
      heating: api.radiator.on,
      ac: api.air_conditioning.on,
      window: api.window.position > 0,
    },
    // dokładne wartości suwaków (0–100), żeby formularz pokazywał to, co naprawdę jest w budynku
    levels: {
      brightness: Number(api.light.brightness ?? 0),
      power: Number(api.radiator.power ?? 0),
      blinds: Number(api.blinds.position ?? 0),
      window: Number(api.window.position ?? 0),
    },
    // czas ostatniej zmiany danych pokoju po stronie budynku (ISO), a nie czas renderu
    updatedAt: api.last_update ?? null,
  }
  room.status = getStatus(room)
  return room
}

// Nasza zmiana -> ciało PATCH dla API
function toPatchBody(changes, setpoint, acSetpoint, levels = {}) {
  const body = {}
  if ('light' in changes) body.light = { on: changes.light }
  if ('blinds' in changes) body.blinds = { position: changes.blinds ? 100 : 0 }
  if ('heating' in changes) body.radiator = { on: changes.heating }
  if ('ac' in changes) body.air_conditioning = { on: changes.ac }
  if ('window' in changes) body.window = { position: changes.window ? 100 : 0 }
  // dokładny poziom wygrywa z przełączeniem 0/100 z `changes`
  if ('brightness' in levels) body.light = { ...body.light, brightness: levels.brightness }
  if ('power' in levels) body.radiator = { ...body.radiator, power: levels.power }
  if ('blinds' in levels) body.blinds = { position: levels.blinds }
  if ('window' in levels) body.window = { position: levels.window }
  if (setpoint !== undefined) body.temperature_setpoint = setpoint
  if (acSetpoint !== undefined) {
    body.air_conditioning = { ...body.air_conditioning, setpoint: acSetpoint }
  }
  return body
}

async function loadRooms() {
  const data = await getBuilding()
  // od najniższego piętra, pokoje bez piętra na końcu; klient grupuje je w tej kolejności
  const order = (room) => (room.floor ? FLOORS.indexOf(room.floor) : FLOORS.length)
  return data.rooms.map(toRoom).sort((a, b) => order(a) - order(b) || a.id - b.id)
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
    if (err instanceof StorageError) throw err // to nie awaria API budynku; obsłuży go index.js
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

  const { setpoint, acSetpoint, devices, levels } = req.body
  const changes = {}
  for (const key of ALL_DEVICES) {
    if (devices && typeof devices[key] === 'boolean' && devices[key] !== room.devices[key]) {
      changes[key] = devices[key]
    }
  }
  const forbidden = Object.keys(changes).filter((key) => !allowed.includes(key))

  // Suwaki: zapisujemy tylko te, które faktycznie się zmieniły (reszta formularza nie ma
  // prawa nadpisać zmian, które ktoś inny zrobił w międzyczasie).
  const levelChanges = {}
  if (levels && typeof levels === 'object') {
    for (const [key, device] of Object.entries(LEVEL_DEVICE)) {
      if (levels[key] === undefined) continue
      const value = Number(levels[key])
      if (!Number.isInteger(value) || value < 0 || value > 100) {
        return res.status(400).json({ message: 'Wartości suwaków muszą być liczbami od 0 do 100' })
      }
      if (value !== room.levels[key]) {
        levelChanges[key] = value
        if (!allowed.includes(device)) forbidden.push(device)
      }
    }
  }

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

  let newAcSetpoint
  if (acSetpoint !== undefined) {
    const value = Number(acSetpoint)
    if (!Number.isInteger(value) || value < 16 || value > 28) {
      return res.status(400).json({ message: 'Temperatura klimatyzacji musi być z zakresu 16–28' })
    }
    if (value !== room.acSetpoint) {
      if (!allowed.includes('ac')) forbidden.push('ac')
      newAcSetpoint = value
    }
  }

  if (forbidden.length > 0) {
    return res.status(403).json({ message: `Brak uprawnień do: ${[...new Set(forbidden)].join(', ')}` })
  }

  const body = toPatchBody(changes, newSetpoint, newAcSetpoint, levelChanges)
  if (Object.keys(body).length === 0) {
    return res.json({ ...room, canControl: allowed })
  }

  const result = await patchRoom(`room${room.id}`, body)
  res.json({ ...toRoom(result.room), canControl: allowed })
}))

router.patch('/:id/info', requireRole('admin'), handle(async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1 || id > 10) {
    return res.status(404).json({ message: 'Nie ma takiego pomieszczenia' })
  }
  const name = String(req.body?.name ?? '').trim()
  const description = String(req.body?.description ?? '').trim()
  const floor = req.body?.floor ?? ''
  if (name.length < 1 || name.length > 30) {
    return res.status(400).json({ message: 'Nazwa musi mieć od 1 do 30 znaków' })
  }

  if (description.length > 60) {
    return res.status(400).json({ message: 'Opis może mieć najwyżej 60 znaków' })
  }
  if (floor !== '' && !FLOORS.includes(floor)) {
    return res.status(400).json({ message: 'Nie ma takiego piętra' })
  }

  await setRoomInfo(id, { name, description, floor })
  const room = (await loadRooms()).find((r) => r.id === id)
  res.json({ ...room, canControl: ALL_DEVICES })
}))

router.post('/reset', requireRole('admin'), handle(async (req, res) => {
  await resetBuilding()
  res.json({ ok: true })
}))

export default router