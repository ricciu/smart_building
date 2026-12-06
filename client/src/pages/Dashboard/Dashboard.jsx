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

function Dashboard() {
  const { user } = useAuth()
  const [rooms, setRooms] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const applyRooms = useCallback((data) => {
    setError('')
    setRooms(data)
    setSelectedId((current) =>
      data.some((room) => room.id === current) ? current : data[0]?.id ?? null
    )
  }, [])

  // przycisk „Odśwież dane”
  const loadRooms = useCallback(
    () =>
      api
        .getRooms()
        .then(applyRooms)
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false)),
    [applyRooms]
  )

  // pierwsze pobranie po wejściu na stronę
  useEffect(() => {
    api
      .getRooms()
      .then(applyRooms)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [applyRooms])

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
      <Header onRefresh={loadRooms} />
      <div className={styles.content}>
        <main className={styles.main}>
          <section className={styles.kpi}>
            <StatCard icon={cloudSun} label="Temperatura zewnętrzna" value="8.5°C" />
            <StatCard icon={droplet} label="Wilgotność zewnętrzna" value="72%" />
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