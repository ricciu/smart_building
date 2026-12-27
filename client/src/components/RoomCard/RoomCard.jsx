import DeviceIndicator from '../DeviceIndicator/DeviceIndicator'
import ClimateIcon from '../ClimateIcon/ClimateIcon'
import { getAlertReasons } from '../../utils/alerts'
import { formatTemp, getClimateLine, isHumidityOutOfRange } from '../../utils/climate'
import { describeRoom } from '../../utils/rooms'
import styles from './RoomCard.module.css'

const DEVICE_ORDER = ['light', 'blinds', 'heating', 'ac', 'window']

// Kafelek ma odpowiadać po jednym spojrzeniu: jaki jest status (ramka, a przy alarmie też plakietka), co się dzieje
// (przy alercie jego przyczyna, w normie jedna linia z getClimateLine) i co jest włączone.
// Pokazujemy tylko to, co wymaga uwagi: wyłączone urządzenia i wilgotność w normie nie zajmują miejsca.
// `showFloor`: piętro jest potrzebne tylko tam, gdzie nie mówi o nim nagłówek grupy.
function RoomCard({
  id,
  name,
  floor,
  description,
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
  const subtitle = describeRoom({ floor: showFloor ? floor : '', description })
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
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
        {status === 'alarm' && <span className={styles.badge}>Alarm</span>}
      </div>

      <p className={styles.temp}>{formatTemp(temperature)}</p>

      {reasons.length > 0 && (
        <p className={styles.reason}>{reasons.map((reason) => reason.short).join(', ')}</p>
      )}
      {climate && (
        <p className={styles.climate} data-tone={climate.tone}>
          {climate.icon && <ClimateIcon name={climate.icon} />}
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
