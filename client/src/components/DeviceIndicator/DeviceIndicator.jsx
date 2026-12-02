import { DEVICES } from './devices'
import styles from './DeviceIndicator.module.css'

function DeviceIndicator({ type, active }) {
  const { icon, label } = DEVICES[type]
  return (
    <span
      className={styles.indicator}
      data-type={type}
      data-active={active}
      title={`${label}: ${active ? 'włączone' : 'wyłączone'}`}
    >
      <img className={styles.icon} src={icon} alt="" />
    </span>
  )
}

export default DeviceIndicator