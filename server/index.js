import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import authRoutes from './routes/auth.js'
import roomsRoutes from './routes/rooms.js'
import usersRoutes from './routes/users.js'
import buildingRoutes from './routes/building.js'
import { ensureBuilding } from './services/buildingApi.js'
const app = express()

app.use(cors({ origin: 'http://localhost:5173' }))
app.use(express.json())

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
})

app.use('/api/auth', authRoutes)
app.use('/api/rooms', roomsRoutes)
app.use('/api/users', usersRoutes)
app.use('/api/building', buildingRoutes)
const PORT = process.env.PORT || 3001
await ensureBuilding().catch((err) => console.error('API budynku niedostępne:', err.message))
app.listen(PORT, () => {
  console.log(`Serwer działa na http://localhost:${PORT}`)
})