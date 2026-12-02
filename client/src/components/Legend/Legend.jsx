import DeviceIndicator from '../DeviceIndicator/DeviceIndicator'
import { DEVICES } from '../DeviceIndicator/devices'
import styles from './Legend.module.css'

function Legend() {
  return (
    <ul className={styles.legend}>
      {Object.entries(DEVICES).map(([type, { label }]) => (
        <li key={type} className={styles.item}>
          <DeviceIndicator type={type} active />
          {label}
        </li>
      ))}
    </ul>
  )
}

export default Legend