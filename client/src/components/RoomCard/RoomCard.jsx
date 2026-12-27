import DeviceIndicator from '../DeviceIndicator/DeviceIndicator'
import { getAlertReasons } from '../../utils/alerts'
import { getClimateLine, isHumidityOutOfRange } from '../../utils/climate'
import styles from './RoomCard.module.css'

const DEVICE_ORDER = ['light', 'blinds', 'heating', 'ac', 'window']
const STATUS_LABEL = { warning: 'Uwaga', alarm: 'Alarm' }

// Kafelek ma odpowiadać po jednym spojrzeniu: jaki jest status (plakietka i ramka), co się dzieje
// (przy alercie jego przyczyna, w normie jedna linia z getClimateLine) i co jest włączone.
// Pokazujemy tylko to, co wymaga uwagi: wyłączone urządzenia i wilgotność w normie nie zajmują miejsca.
// `showFloor`: piętro jest potrzebne tylko tam, gdzie nie mówi o nim nagłówek grupy.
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
  showFloor,
  unsaved,
  onClick,
}) {
  const reasons = getAlertReasons({ temperature, devices })
  const climate = reasons.length === 0 && getClimateLine({ temperature, setpoint, devices })
  const activeDevices = DEVICE_ORDER.filter((type) => devices[type])
  const viewOnly = canControl?.length === 0

  return (
    <button
      type="button"
      className={styles.card}
      data-room-id={id} // po tym Dashboard odnajduje kafelek, żeby oddać mu focus po zamknięciu arkusza
      data-status={status}
      data-selected={selected}
      aria-pressed={selected}
      onClick={onClick}
    >
      <div className={styles.top}>
        <div>
          <p className={styles.name}>{name}</p>
          {showFloor && <p className={styles.floor}>{floor}</p>}
        </div>
        {status !== 'ok' && (
          <span className={styles.badge} data-status={status}>
            {STATUS_LABEL[status]}
          </span>
        )}
      </div>

      <p className={styles.temp}>{temperature}°C</p>

      {reasons.length > 0 && (
        <p className={styles.reason}>{reasons.map((reason) => reason.short).join(', ')}</p>
      )}
      {climate && (
        <p className={styles.climate} data-tone={climate.tone}>
          <span aria-hidden="true">{climate.arrow}</span>
          {climate.text}
        </p>
      )}

      <span className={styles.chips}>
        {activeDevices.length === 0 ? (
          <span className={styles.off}>Wszystko wyłączone</span>
        ) : (
          activeDevices.map((type) => <DeviceIndicator key={type} type={type} />)
        )}
        {isHumidityOutOfRange(humidity) && (
          <span className={styles.chip} data-kind="humidity">
            Wilgotność {humidity}%
          </span>
        )}
      </span>

      {unsaved && <p className={styles.unsaved}>Niezapisane zmiany</p>}
      {viewOnly && <p className={styles.viewOnly}>Tylko podgląd</p>}
    </button>
  )
}

export default RoomCard
