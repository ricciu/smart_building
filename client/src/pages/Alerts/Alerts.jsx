import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Header from '../../components/Header/Header'
import { api } from '../../api/client'
import { getAlertReasons } from '../../utils/alerts'
import styles from './Alerts.module.css'

const REFRESH_MS = 10000

function Alerts() {
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setRooms(await api.getRooms())
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(() => {
      if (!document.hidden) load()
    }, REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  const alerts = rooms
    .map((room) => ({ room, reasons: getAlertReasons(room) }))
    .filter((item) => item.reasons.length > 0)
    .sort((a, b) => (b.room.status === 'alarm') - (a.room.status === 'alarm'))

  return (
    <div>
      <Header />
      <main className={styles.main}>
        <div>
          <h2 className={styles.title}>Alerty</h2>
          <p className={styles.sub}>
            {loading ? 'Ładowanie…' : alerts.length === 0 ? 'Brak aktywnych alertów' : `Aktywne: ${alerts.length}`}
          </p>
        </div>

        {error && <p className={styles.sub}>Nie udało się pobrać danych: {error}</p>}

        <ul className={styles.list}>
          {alerts.map(({ room, reasons }) => (
            <li key={room.id} className={styles.item} data-status={room.status}>
              <div className={styles.top}>
                <p className={styles.name}>
                  {room.name} <span className={styles.floor}>· {room.floor}</span>
                </p>
                <span className={styles.badge} data-status={room.status}>
                  {room.status === 'alarm' ? 'Alarm' : 'Ostrzeżenie'}
                </span>
              </div>
              <ul className={styles.reasons}>
                {reasons.map((reason) => (
                  <li key={reason.text}>{reason.text}</li>
                ))}
              </ul>
              <Link to="/" className={styles.link}>Przejdź do panelu</Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  )
}

export default Alerts