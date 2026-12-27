import { useMemo } from 'react'
import { useRooms } from '../../data/useRooms'
import { getActiveAlerts } from '../../utils/alerts'
import { plural } from '../../utils/plural'
import bell from '../../assets/icons/bell.svg'
import styles from './AlertsButton.module.css'

// "1 aktywny", "3 aktywne", "5 aktywnych", "12 aktywnych", "22 aktywne"
const activeWord = (count) => plural(count, 'aktywny', 'aktywne', 'aktywnych')

// Dzwonek alertów w nagłówku strony. Nie pływa nad treścią, więc niczego nie zasłania; od tabletu
// w górę nagłówek jest przyklejony, więc dzwonek jest zawsze pod ręką.
// Po atrybucie data-alerts-trigger panel alertów odnajduje element, któremu oddaje focus.
function AlertsButton() {
  const { rooms, lastUpdated, openAlerts, newAlertTick } = useRooms()
  const alerts = useMemo(() => getActiveAlerts(rooms), [rooms])
  const count = alerts.length
  // alarmy są na początku listy, więc wystarczy sprawdzić pierwszy wpis
  const level = count === 0 ? 'none' : alerts[0].room.status === 'alarm' ? 'alarm' : 'warning'

  let label = count === 0 ? 'Alerty: brak aktywnych' : `Alerty: ${count} ${activeWord(count)}`
  if (!lastUpdated) label = 'Alerty: brak danych'
  if (level === 'alarm') label += ', w tym alarm'

  return (
    <button
      type="button"
      className={styles.button}
      data-level={level}
      data-alerts-trigger=""
      aria-label={label}
      aria-haspopup="dialog"
      onClick={openAlerts}
    >
      <img src={bell} alt="" width="24" height="24" className={styles.icon} />
      {count > 0 && (
        <span className={styles.badge} aria-hidden="true">
          {count}
        </span>
      )}
      {/* nowy `key` przy każdej serii alertów montuje element od nowa i animacja startuje od zera */}
      {newAlertTick > 0 && <span key={newAlertTick} className={styles.pulse} aria-hidden="true" />}
    </button>
  )
}

export default AlertsButton
