import { useMemo } from 'react'
import { useRooms } from '../../data/useRooms'
import { getActiveAlerts } from '../../utils/alerts'
import bell from '../../assets/icons/bell.svg'
import styles from './AlertsButton.module.css'

// "1 aktywny", "3 aktywne", "5 aktywnych", "12 aktywnych", "22 aktywne"
function activeWord(count) {
  if (count === 1) return 'aktywny'
  const lastTwo = count % 100
  const last = count % 10
  return last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14) ? 'aktywne' : 'aktywnych'
}

// Pływający dzwonek w prawym dolnym rogu, renderowany raz w App (tylko dla zalogowanego).
// `ref` wskazuje przycisk, żeby panel mógł oddać mu focus po zamknięciu.
function AlertsButton({ ref }) {
  const { rooms, openAlerts, newAlertTick } = useRooms()
  const alerts = useMemo(() => getActiveAlerts(rooms), [rooms])
  const count = alerts.length
  // alarmy są na początku listy, więc wystarczy sprawdzić pierwszy wpis
  const level = count === 0 ? 'none' : alerts[0].room.status === 'alarm' ? 'alarm' : 'warning'

  let label = count === 0 ? 'Alerty: brak aktywnych' : `Alerty: ${count} ${activeWord(count)}`
  if (level === 'alarm') label += ', w tym alarm'

  return (
    <>
      <button
        ref={ref}
        type="button"
        className={styles.button}
        data-level={level}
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
      {/* rezerwa na końcu strony, żeby przycisk nie przykrywał ostatnich elementów po przewinięciu */}
      <div className={styles.spacer} aria-hidden="true" />
    </>
  )
}

export default AlertsButton
