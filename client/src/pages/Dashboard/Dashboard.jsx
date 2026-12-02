import { useState } from 'react'
import Header from '../../components/Header/Header'
import StatCard from '../../components/StatCard/StatCard'
import RoomCard from '../../components/RoomCard/RoomCard'
import RoomDetail from '../../components/RoomDetail/RoomDetail'
import Legend from '../../components/Legend/Legend'
import { rooms as initialRooms } from '../../data/rooms'
import cloudSun from '../../assets/icons/cloud-sun.svg'
import droplet from '../../assets/icons/droplet.svg'
import thermometer from '../../assets/icons/thermometer.svg'
import bell from '../../assets/icons/bell.svg'
import styles from './Dashboard.module.css'
import { getStatus } from '../../utils/alerts'
function Dashboard() {
  const [rooms, setRooms] = useState(
    initialRooms.map((room) => ({ ...room, status: getStatus(room) }))
)
  const [selectedId, setSelectedId] = useState(5)
  const selected = rooms.find((room) => room.id === selectedId)
  const alertCount = rooms.filter((room) => room.status !== 'ok').length
  function handleSave(updated) {
    const withStatus = { ...updated, status: getStatus(updated) }
    setRooms(rooms.map((room) => (room.id === withStatus.id ? withStatus : room)))
}

  return (
    <div>
      <Header />
      <div className={styles.content}>
        <main className={styles.main}>
          <section className={styles.kpi}>
            <StatCard icon={cloudSun} label="Temperatura zewnętrzna" value="8.5°C" />
            <StatCard icon={droplet} label="Wilgotność zewnętrzna" value="72%" />
            <StatCard icon={thermometer} label="Średnia temp. w budynku" value="21.9°C" />
            <StatCard icon={bell} label="Aktywne alerty" value={alertCount} />
          </section>

          <section>
            <div className={styles.sectionHead}>
              <div>
                <h2 className={styles.sectionTitle}>Pomieszczenia</h2>
                <p className={styles.sectionSub}>{rooms.length} pomieszczeń</p>
              </div>
              <Legend />
            </div>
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
          <RoomDetail key={selected.id} room={selected} onSave={handleSave} />
        </aside>
      </div>
    </div>
  )
}

export default Dashboard