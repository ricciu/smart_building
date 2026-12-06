import { useEffect, useState } from 'react'
import Header from '../../components/Header/Header'
import Button from '../../components/Button/Button'
import { api } from '../../api/client'
import styles from './Settings.module.css'

function Settings() {
  const [rooms, setRooms] = useState([])
  const [names, setNames] = useState({})
  const [message, setMessage] = useState(null)

  useEffect(() => {
    api
      .getRooms()
      .then((data) => {
        setRooms(data)
        setNames(Object.fromEntries(data.map((room) => [room.id, room.name])))
      })
      .catch((err) => setMessage({ type: 'error', text: err.message }))
  }, [])

  const changed = rooms.filter((room) => (names[room.id] ?? room.name).trim() !== room.name)

  async function handleSave() {
    setMessage(null)
    try {
      const updated = await Promise.all(
        changed.map((room) => api.renameRoom(room.id, names[room.id].trim()))
      )
      setRooms((prev) => prev.map((room) => updated.find((u) => u.id === room.id) ?? room))
      setMessage({ type: 'ok', text: 'Zapisano nazwy pomieszczeń' })
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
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
                  value={names[room.id] ?? ''}
                  maxLength={30}
                  onChange={(e) => setNames({ ...names, [room.id]: e.target.value })}
                />
              </label>
            ))}
          </div>

          {message && (
            <p className={styles.message} data-type={message.type} role="status">
              {message.text}
            </p>
          )}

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