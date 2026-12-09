import { useState } from 'react'
import Header from '../../components/Header/Header'
import Button from '../../components/Button/Button'
import { useToast } from '../../components/Toast/useToast'
import { api } from '../../api/client'
import { useRooms } from '../../data/useRooms'
import styles from './Settings.module.css'

function Settings() {
  const { rooms, reload } = useRooms()
  const toast = useToast()
  // tylko to, co użytkownik wpisał; pola, których nie ruszył, pokazują nazwę z kontekstu
  const [names, setNames] = useState({})

  const nameOf = (room) => names[room.id] ?? room.name
  const changed = rooms.filter((room) => nameOf(room).trim() !== room.name)

  async function handleSave() {
    try {
      await Promise.all(changed.map((room) => api.renameRoom(room.id, nameOf(room).trim())))
      await reload() // nowe nazwy widać od razu także w panelu i na liście alertów
      setNames({})
      toast.success('Zapisano nazwy pomieszczeń')
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div>
      <Header />
      <div className={styles.content}>
        <div>
          <h2 className={styles.title}>Ustawienia budynku</h2>
          <p className={styles.sub}>
            Nadaj pomieszczeniom własne nazwy, zobaczą je wszyscy domownicy.
          </p>
        </div>

        <section className={styles.card}>
          <h3 className={styles.cardTitle}>Nazwy pomieszczeń</h3>
          <div className={styles.grid}>
            {rooms.map((room) => (
              <label key={room.id} className={styles.field}>
                {room.floor}
                <input
                  value={nameOf(room)}
                  maxLength={30}
                  onChange={(e) => setNames({ ...names, [room.id]: e.target.value })}
                />
              </label>
            ))}
          </div>

          <div className={styles.actions}>
            <Button disabled={changed.length === 0} onClick={handleSave}>
              Zapisz zmiany
            </Button>
          </div>
        </section>
      </div>
    </div>
  )
}

export default Settings