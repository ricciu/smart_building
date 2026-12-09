import Header from '../../components/Header/Header'
import StatCard from '../../components/StatCard/StatCard'
import RoomCard from '../../components/RoomCard/RoomCard'
import RoomDetail from '../../components/RoomDetail/RoomDetail'
import Legend from '../../components/Legend/Legend'
import { useToast } from '../../components/Toast/useToast'
import { api } from '../../api/client'
import { useAuth } from '../../auth/useAuth'
import { useRooms } from '../../data/useRooms'
import cloudSun from '../../assets/icons/cloud-sun.svg'
import droplet from '../../assets/icons/droplet.svg'
import thermometer from '../../assets/icons/thermometer.svg'
import bell from '../../assets/icons/bell.svg'
import styles from './Dashboard.module.css'

function Dashboard() {
  const { user } = useAuth()
  const toast = useToast()
  const { rooms, outside, loading, error, reload, saveRoom, selectedRoomId, selectRoom } = useRooms()

  async function handleReset() {
    if (!window.confirm('Czy na pewno? Stan budynku wróci do początkowego.')) return
    try {
      await api.resetRooms()
      await reload()
      toast.success('Przywrócono stan początkowy budynku')
    } catch (err) {
      toast.error(err.message)
    }
  }

  // brak wybranego (albo zniknął z listy) pokoju = pierwszy z listy
  const selected = rooms.find((room) => room.id === selectedRoomId) ?? rooms[0]
  const alertCount = rooms.filter((room) => room.status !== 'ok').length
  const avgTemp = rooms.length
    ? (rooms.reduce((sum, room) => sum + Number(room.temperature), 0) / rooms.length).toFixed(1)
    : '–'

  const handleSave = (changes) => saveRoom(selected.id, changes)

  return (
    <div>
      <Header onRefresh={reload} onReset={user.role === 'admin' ? handleReset : undefined} />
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
                  selected={room.id === selected?.id}
                  onClick={() => selectRoom(room.id)}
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