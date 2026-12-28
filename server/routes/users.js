import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { authenticate, requireRole } from '../middleware/auth.js'
import { getUsers, saveUsers } from '../data/users.js'

const router = Router()
const DEVICE_KEYS = ['light', 'blinds', 'heating', 'ac', 'window']
const publicUser = ({ passwordHash, ...user }) => ({ ...user, blocked: Boolean(user.blocked) })

router.use(authenticate, requireRole('admin'))

function normalizeRooms(rooms) {
  if (!Array.isArray(rooms)) return []
  const seen = new Set()
  const result = []
  for (const entry of rooms) {
    const roomId = Number(entry.roomId)
    if (!Number.isInteger(roomId) || seen.has(roomId)) continue
    seen.add(roomId)
    result.push({ roomId, devices: (entry.devices || []).filter((d) => DEVICE_KEYS.includes(d)) })
  }
  return result
}

// Id nigdy się nie powtarza, także po usunięciu konta: token usuniętej osoby jest ważny do 8 h
// i przy ponownie użytym id otwierałby cudze konto.
const nextId = () => Math.max(Date.now(), ...getUsers().map((u) => u.id + 1))

const activeAdmins = () => getUsers().filter((u) => u.role === 'admin' && !u.blocked).length

router.get('/', (req, res) => {
  res.json(getUsers().map(publicUser))
})

router.post('/', async (req, res) => {
  // `field` w odpowiedzi mówi formularzowi, przy którym polu pokazać błąd
  const { login, password, displayName, role, rooms } = req.body ?? {}
  const name = String(displayName || '').trim()

  if (!/^[a-z0-9_]{3,20}$/i.test(String(login || ''))) {
    return res.status(400).json({ message: 'Login: 3–20 znaków (litery, cyfry, _)', field: 'login' })
  }
  const taken = getUsers().find((u) => u.login.toLowerCase() === String(login).toLowerCase())
  if (taken) {
    const owner = `${taken.displayName}${taken.blocked ? ' (zablokowane)' : ''}`
    return res.status(400).json({ message: `Login zajęty przez konto: ${owner}`, field: 'login' })
  }
  if (String(password || '').length < 6) {
    return res.status(400).json({ message: 'Hasło musi mieć co najmniej 6 znaków', field: 'password' })
  }
  if (name.length < 1 || name.length > 30) {
    return res.status(400).json({ message: 'Nazwa wyświetlana: 1–30 znaków', field: 'displayName' })
  }
  if (!['admin', 'user'].includes(role)) {
    return res.status(400).json({ message: 'Nieprawidłowa rola', field: 'role' })
  }

  const user = {
    id: nextId(),
    login: String(login),
    passwordHash: bcrypt.hashSync(String(password), 10),
    displayName: name,
    role,
    blocked: false,
    rooms: role === 'admin' ? 'all' : normalizeRooms(rooms),
  }
  await saveUsers([...getUsers(), user])
  res.status(201).json(publicUser(user))
})

router.patch('/:id', async (req, res) => {
  const user = getUsers().find((u) => u.id === Number(req.params.id))
  if (!user) return res.status(404).json({ message: 'Nie ma takiego konta' })

  const { displayName, role, rooms, password, blocked } = req.body ?? {}
  const newRole = role ?? user.role
  const newBlocked = blocked ?? Boolean(user.blocked)

  if (!['admin', 'user'].includes(newRole)) {
    return res.status(400).json({ message: 'Nieprawidłowa rola', field: 'role' })
  }
  if (blocked === true && user.id === req.user.id) {
    return res.status(400).json({ message: 'Nie możesz zablokować własnego konta' })
  }
  const losesAdmin = user.role === 'admin' && !user.blocked && (newRole !== 'admin' || newBlocked)
  if (losesAdmin && activeAdmins() <= 1) {
    return res.status(400).json({
      message: 'Musi pozostać co najmniej jeden aktywny Administrator',
      field: newRole !== 'admin' ? 'role' : undefined,
    })
  }

  // najpierw walidacja wszystkich pól, dopiero potem zapis – żeby błąd nie zostawiał częściowej zmiany
  let name
  if (displayName !== undefined) {
    name = String(displayName).trim()
    if (name.length < 1 || name.length > 30) {
      return res.status(400).json({ message: 'Nazwa wyświetlana: 1–30 znaków', field: 'displayName' })
    }
  }
  if (password && String(password).length < 6) {
    return res.status(400).json({ message: 'Hasło musi mieć co najmniej 6 znaków', field: 'password' })
  }

  const updated = {
    ...user,
    ...(name !== undefined ? { displayName: name } : {}),
    ...(password ? { passwordHash: bcrypt.hashSync(String(password), 10) } : {}),
    role: newRole,
    blocked: newBlocked,
    rooms:
      newRole === 'admin'
        ? 'all'
        : rooms !== undefined
          ? normalizeRooms(rooms)
          : user.rooms === 'all'
            ? []
            : user.rooms,
  }
  await saveUsers(getUsers().map((u) => (u.id === user.id ? updated : u)))

  res.json(publicUser(updated))
})

// Usuwa konto na stałe (razem ze skrótem hasła i uprawnieniami), więc login jest od razu wolny.
// Własnego konta nie można usunąć, dzięki czemu zawsze zostaje aktywny administrator.
router.delete('/:id', async (req, res) => {
  const user = getUsers().find((u) => u.id === Number(req.params.id))
  if (!user) return res.status(404).json({ message: 'Nie ma takiego konta' })
  if (user.id === req.user.id) {
    return res.status(400).json({ message: 'Nie możesz usunąć własnego konta' })
  }

  await saveUsers(getUsers().filter((u) => u.id !== user.id))
  res.json({ ok: true })
})

export default router