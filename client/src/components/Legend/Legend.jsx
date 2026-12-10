import { HUMIDITY_RANGE } from '../../utils/climate'
import styles from './Legend.module.css'

const STATUSES = [
  { status: 'ok', label: 'W normie' },
  { status: 'warning', label: 'Uwaga' },
  { status: 'alarm', label: 'Alarm' },
]

// Legenda zostaje, ale zmieniła treść. Poprzednia lista ikon urządzeń jest zbędna, bo
// plakietki na kafelkach mają teraz własne podpisy. Wyjaśniamy to, czego kafelek nie mówi
// słowami: co znaczy kolor lewej krawędzi (status pokoju) i dlaczego niektórych rzeczy
// (wyłączonych urządzeń, wilgotności w normie) na kafelku nie ma.
function Legend() {
  return (
    <div className={styles.legend}>
      <ul className={styles.statuses}>
        {STATUSES.map(({ status, label }) => (
          <li key={status} className={styles.item}>
            <span className={styles.swatch} data-status={status} aria-hidden="true" />
            {label}
          </li>
        ))}
      </ul>
      <p className={styles.hint}>
        Plakietki pokazują tylko włączone urządzenia. Wilgotność pojawia się, gdy wyjdzie poza{' '}
        {HUMIDITY_RANGE.min}–{HUMIDITY_RANGE.max}%.
      </p>
    </div>
  )
}

export default Legend
