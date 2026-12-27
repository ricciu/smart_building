import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import authRoutes from './routes/auth.js'
import roomsRoutes from './routes/rooms.js'
import usersRoutes from './routes/users.js'
import buildingRoutes from './routes/building.js'
import { getMissingConfig } from './config.js'
import { refreshState, StorageError } from './data/store.js'
import { ensureBuilding } from './services/buildingApi.js'
const app = express()

// tylko praca lokalna: na Vercelu klient i API mają ten sam adres
app.use(cors({ origin: 'http://localhost:5173' }))
app.use(express.json())

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
})

app.use(async (req, res, next) => {
  await refreshState({ fresh: req.method !== 'GET' })
  const missing = getMissingConfig()
  if (missing.length === 0) return next()
  res.status(500).json({ message: `Serwer nie jest skonfigurowany, brakuje: ${missing.join(', ')}` })
})

app.use('/api/auth', authRoutes)
app.use('/api/rooms', roomsRoutes)
app.use('/api/users', usersRoutes)
app.use('/api/building', buildingRoutes)
// nieudany zapis ustawień: klient pokazuje `message` w toaście
app.use((err, req, res, next) => {
  if (!(err instanceof StorageError)) return next(err)
  console.error(err.message)
  res.status(500).json({ message: err.message })
})
const PORT = process.env.PORT || 3001
await ensureBuilding().catch((err) => console.error('API budynku niedostępne:', err.message))
app.listen(PORT, () => {
  console.log(`Serwer działa na http://localhost:${PORT}`)
})