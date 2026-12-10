import DeviceIndicator from '../DeviceIndicator/DeviceIndicator'
import { getClimateLine, isHumidityOutOfRange } from '../../utils/climate'
import styles from './RoomCard.module.css'

const DEVICE_ORDER = ['light', 'blinds', 'heating', 'ac', 'window']
const STATUS_LABEL = { warning: 'Uwaga', alarm: 'Alarm' }

// Kafelek ma odpowiadać po jednym spojrzeniu: jaki jest status (lewa krawędź), co się dzieje
// z temperaturą (jedna linia z getClimateLine) i co jest włączone. Pokazujemy tylko to, co
// wymaga uwagi: wyłączone urządzenia i wilgotność w normie nie zajmują miejsca.
function RoomCard({
  id,
  name,
  floor,
  temperature,
  setpoint,
  humidity,
  status = 'ok',
  devices,
  canControl,
  selected,
  onClick,
}) {
  const climate = getClimateLine({ temperature, setpoint, devices })
  const activeDevices = DEVICE_ORDER.filter((type) => devices[type])
  const viewOnly = canControl?.length === 0

  return (
    <button
      type="button"
      className={styles.card}
      data-room-id={id} // po tym Dashboard odnajduje kafelek, żeby oddać mu focus po zamknięciu arkusza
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

      {climate && (
        <p className={styles.climate} data-tone={climate.tone}>
          <span aria-hidden="true">{climate.arrow}</span>
          {climate.text}
        </p>
      )}

      <span className={styles.chips}>
        {activeDevices.length === 0 ? (
          <span className={styles.chip} data-kind="off">
            Wszystko wyłączone
          </span>
        ) : (
          activeDevices.map((type) => <DeviceIndicator key={type} type={type} />)
        )}
        {isHumidityOutOfRange(humidity) && (
          <span className={styles.chip} data-kind="humidity">
            Wilgotność {humidity}%
          </span>
        )}
      </span>

      {viewOnly && <p className={styles.viewOnly}>Tylko podgląd</p>}
    </button>
  )
}

export default RoomCard
