import { useCallback, useEffect, useState } from 'react'
import Header from '../../components/Header/Header'
import StatCard from '../../components/StatCard/StatCard'
import RoomCard from '../../components/RoomCard/RoomCard'
import RoomDetail from '../../components/RoomDetail/RoomDetail'
import Legend from '../../components/Legend/Legend'
import { api } from '../../api/client'
import { useAuth } from '../../auth/useAuth'
import cloudSun from '../../assets/icons/cloud-sun.svg'
import droplet from '../../assets/icons/droplet.svg'
import thermometer from '../../assets/icons/thermometer.svg'
import bell from '../../assets/icons/bell.svg'
import styles from './Dashboard.module.css'

const REFRESH_MS = 10000

function Dashboard() {
  const { user } = useAuth()
  const [rooms, setRooms] = useState([])
  const [outside, setOutside] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadAll = useCallback(async () => {
    try {
      const [data, outsideData] = await Promise.all([api.getRooms(), api.getOutside()])
      setError('')
      setRooms(data)
      setOutside(outsideData)
      setSelectedId((current) =>
        data.some((room) => room.id === current) ? current : data[0]?.id ?? null
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  // pierwsze pobranie + automatyczne odświeżanie
  useEffect(() => {
    loadAll()
    const timer = setInterval(() => {
      if (!document.hidden) loadAll()
    }, REFRESH_MS)
    return () => clearInterval(timer)
  }, [loadAll])

  async function handleReset() {
    if (!window.confirm('Czy na pewno? Stan budynku wróci do początkowego.')) return
    try {
      await api.resetRooms()
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const selected = rooms.find((room) => room.id === selectedId)
  const alertCount = rooms.filter((room) => room.status !== 'ok').length
  const avgTemp = rooms.length
    ? (rooms.reduce((sum, room) => sum + Number(room.temperature), 0) / rooms.length).toFixed(1)
    : '–'

  async function handleSave(changes) {
    const updated = await api.updateRoom(selected.id, changes)
    setRooms((prev) => prev.map((room) => (room.id === updated.id ? updated : room)))
  }

  return (
    <div>
      <Header onRefresh={loadAll} onReset={user.role === 'admin' ? handleReset : undefined} />
      <div className={styles.content}>
        <main className={styles.main}>
          <section className={styles.kpi}>
            <StatCard
              icon={cloudSun}
              label="Temperatura zewnętrzna"
              value={outside ? `${outside.temperature}°C` : '–'}
            />
            <StatCard
              icon={droplet}
              label="Wilgotność zewnętrzna"
              value={outside ? `${outside.humidity}%` : '–'}
            />
            <StatCard icon={thermometer} label="Średnia temp. w budynku" value={`${avgTemp}°C`} />
            <StatCard icon={bell} label="Aktywne alerty" value={alertCount} />
          </section>

          <section>
            <div className={styles.sectionHead}>
              <div>
                <h2 className={styles.sectionTitle}>
                  {user.role === 'admin' ? 'Pomieszczenia' : 'Moje pomieszczenia'}
                </h2>
                <p className={styles.sectionSub}>{rooms.length} pomieszczeń</p>
              </div>
              <Legend />
            </div>

            {loading && <p className={styles.sectionSub}>Ładowanie pomieszczeń…</p>}
            {error && <p className={styles.sectionSub}>Nie udało się pobrać danych: {error}</p>}

            <div className={styles.rooms}>
              {rooms.map((room) => (
                <RoomCard
                  key={room.id}
                  {...room}
                  selected={room.id === selectedId}
                  onClick={() => setSelectedId(room.id)}
                />
              ))}
            </div>
          </section>
        </main>

        <aside>
          {selected && <RoomDetail key={selected.id} room={selected} onSave={handleSave} />}
        </aside>
      </div>
    </div>
  )
}

export default Dashboard