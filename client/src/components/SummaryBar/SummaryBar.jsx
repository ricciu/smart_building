import { useState } from 'react'
import { formatTemp } from '../../utils/climate'
import { plural } from '../../utils/plural'
import refreshIcon from '../../assets/icons/refresh.svg'
import styles from './SummaryBar.module.css'

// Pasek nad listą pokoi: najpierw alerty (przycisk otwiera panel alertów), potem spokojne tło.
// `alertCount` równe null = nie ma jeszcze danych, więc nie mówimy, że jest spokój.
function SummaryBar({ alertCount, level, onShowAlerts, outside, avgTemp, lastUpdated, onRefresh }) {
  const [refreshing, setRefreshing] = useState(false)
  const time = lastUpdated?.toLocaleTimeString('pl-PL')

  async function handleRefresh() {
    if (refreshing) return
    setRefreshing(true)
    try {
      await onRefresh()
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <section className={styles.bar} aria-label="Podsumowanie">
      {alertCount === 0 && <p className={styles.calm}>Brak alertów</p>}
      {alertCount > 0 && (
        <button
          type="button"
          className={styles.alerts}
          data-level={level}
          data-alerts-trigger=""
          aria-haspopup="dialog"
          onClick={onShowAlerts}
        >
          {alertCount} {plural(alertCount, 'aktywny alert', 'aktywne alerty', 'aktywnych alertów')}
          <span className={styles.more}>Zobacz</span>
        </button>
      )}
      <dl className={styles.stats}>
        <div>
          <dt>Na zewnątrz</dt>
          <dd>{outside ? `${formatTemp(outside.temperature)}, wilgotność ${outside.humidity}%` : '–'}</dd>
        </div>
        <div>
          <dt>Wewnątrz średnio</dt>
          <dd>{avgTemp === null ? '–' : formatTemp(avgTemp)}</dd>
        </div>
      </dl>
      {/* dane i tak odświeżają się same co 10 s; przycisk jest tylko "na życzenie" */}
      <button
        type="button"
        className={styles.refresh}
        data-busy={refreshing}
        aria-label={time ? `Odśwież dane. Zaktualizowano ${time}` : 'Odśwież dane'}
        title="Odśwież dane (godzina ostatniej aktualizacji)"
        onClick={handleRefresh}
      >
        {time}
        <img src={refreshIcon} alt="" width="20" height="20" className={styles.refreshIcon} />
      </button>
    </section>
  )
}

export default SummaryBar
