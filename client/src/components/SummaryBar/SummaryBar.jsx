import { plural } from '../../utils/plural'
import styles from './SummaryBar.module.css'

// Jeden pasek podsumowania nad listą pokoi. Alerty są pierwsze i otwierają panel alertów;
// reszta to tło. `alertCount` równe null = nie ma jeszcze danych, więc nie udajemy, że jest spokój.
function SummaryBar({ alertCount, level, outside, avgTemp, onShowAlerts }) {
  const unknown = alertCount === null
  const text = unknown
    ? 'Brak danych o alertach'
    : alertCount === 0
      ? 'Brak alertów'
      : `${alertCount} ${plural(alertCount, 'aktywny alert', 'aktywne alerty', 'aktywnych alertów')}`

  return (
    <section className={styles.bar} aria-label="Podsumowanie">
      <button
        type="button"
        className={styles.alerts}
        data-level={unknown ? 'unknown' : level}
        aria-haspopup="dialog"
        onClick={onShowAlerts}
      >
        <span>{text}</span>
        {alertCount > 0 && <span className={styles.more}>Zobacz</span>}
      </button>
      <dl className={styles.stats}>
        <div>
          <dt>Na zewnątrz</dt>
          <dd>{outside ? `${outside.temperature}°C, wilgotność ${outside.humidity}%` : '–'}</dd>
        </div>
        <div>
          <dt>Średnia w pomieszczeniach</dt>
          <dd>{avgTemp === null ? '–' : `${avgTemp}°C`}</dd>
        </div>
      </dl>
    </section>
  )
}

export default SummaryBar
