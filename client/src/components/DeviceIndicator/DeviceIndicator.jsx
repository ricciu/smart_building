import { DEVICES } from './devices'
import styles from './DeviceIndicator.module.css'

// Podpisana plakietka włączonego urządzenia (ikona + krótkie słowo). Wyłączonych urządzeń
// nie rysujemy wcale, więc komponent nie ma stanu "nieaktywne".
function DeviceIndicator({ type }) {
  const { icon, label, shortLabel } = DEVICES[type]
  return (
    <span className={styles.indicator} data-type={type} title={label}>
      <img className={styles.icon} src={icon} alt="" />
      {shortLabel}
    </span>
  )
}

export default DeviceIndicator
