import { useState } from 'react'
import Header from '../../components/Header/Header'
import StatCard from '../../components/StatCard/StatCard'
import RoomCard from '../../components/RoomCard/RoomCard'
import Toggle from '../../components/Toggle/Toggle';
import Slider from '../../components/Slider/Slider';
import { rooms } from '../../data/rooms'
import cloudSun from '../../assets/icons/cloud-sun.svg'
import droplet from '../../assets/icons/droplet.svg'
import thermometer from '../../assets/icons/thermometer.svg'
import bell from '../../assets/icons/bell.svg'
import styles from './Dashboard.module.css'

function Dashboard() {
  const [selectedId, setSelectedId] = useState(5)
  const selected = rooms.find((room) => room.id === selectedId)

  return (
    <div>
      <Header />
      <div style={{ padding: 24, maxWidth: 300 }}>
        <Toggle label="test" checked={true} onChange={() => {}} />
        <Slider label="Jasność" value={70} onChange={() => {}} />
        </div>
      <div className={styles.content}>
        <main className={styles.main}>
          <section className={styles.kpi}>
            <StatCard icon={cloudSun} label="Temperatura zewnętrzna" value="8.5°C" />
            <StatCard icon={droplet} label="Wilgotność zewnętrzna" value="72%" />
            <StatCard icon={thermometer} label="Średnia temp. w budynku" value="21.9°C" />
            <StatCard icon={bell} label="Aktywne alerty" value="4" />
          </section>

          <section>
            <h2 className={styles.sectionTitle}>Pomieszczenia</h2>
            <p className={styles.sectionSub}>{rooms.length} pomieszczeń</p>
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

        <aside className={styles.side}>
          <h2 className={styles.sideTitle}>{selected.name}</h2>
          <p className={styles.sectionSub}>
            {selected.floor} · temperatura {selected.temperature}°C
          </p>
        </aside>
      </div>
    </div>
  )
}

export default Dashboard