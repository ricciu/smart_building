import DeviceIndicator from '../DeviceIndicator/DeviceIndicator'
import styles from './RoomCard.module.css'

const DEVICE_ORDER = ['light', 'blinds', 'heating', 'ac', 'window']
const STATUS_LABEL = { warning: 'Uwaga', alarm: 'Alarm' }

function RoomCard({ name, floor, temperature, setpoint, humidity, status = 'ok', devices, selected, onClick }) {
  return (
    <button
      className={styles.card}
      data-status={status}
      data-selected={selected}
      onClick={onClick}
    >
      <div className={styles.top}>
        <div>
          <p className={styles.name}>{name}</p>
          <p className={styles.floor}>{floor}</p>
        </div>
        {status !== 'ok' && (
          <span className={styles.badge} data-status={status}>
            {STATUS_LABEL[status]}
          </span>
        )}
      </div>
      <p className={styles.temp}>{temperature}°C</p>
      <p className={styles.meta}>
        Zadana {setpoint}°C · Wilgotność {humidity}%
      </p>
      <div className={styles.devices}>
        {DEVICE_ORDER.map((type) => (
          <DeviceIndicator key={type} type={type} active={devices[type]} />
        ))}
      </div>
    </button>
  )
}

export default RoomCard