import { DEVICES } from './devices'
import styles from './DeviceIndicator.module.css'

// Włączone urządzenie: ikona i krótkie słowo, bez tła. Wyłączonych urządzeń
// nie rysujemy wcale, więc komponent nie ma stanu "nieaktywne".
function DeviceIndicator({ type }) {
  const { icon, label, shortLabel } = DEVICES[type]
  return (
    <span className={styles.indicator} title={label}>
      <img className={styles.icon} src={icon} alt="" />
      {shortLabel}
    </span>
  )
}

export default DeviceIndicator
