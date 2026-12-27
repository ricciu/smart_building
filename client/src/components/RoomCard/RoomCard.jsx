import DeviceIndicator from '../DeviceIndicator/DeviceIndicator'
import ClimateIcon from '../ClimateIcon/ClimateIcon'
import { getAlertReasons } from '../../utils/alerts'
import { formatTemp, getClimateLine, isHumidityOutOfRange } from '../../utils/climate'
import styles from './RoomCard.module.css'

const STATUS_LABEL = { warning: 'Uwaga', alarm: 'Alarm' }
const DEVICE_ORDER = ['light', 'blinds', 'heating', 'ac', 'window']

// Kafelek ma odpowiadać po jednym spojrzeniu: jaki jest status (plakietka i ramka), co się dzieje
// (przy alercie jego przyczyna, w normie jedna linia z getClimateLine) i co jest włączone.
// Pokazujemy tylko to, co wymaga uwagi: wyłączone urządzenia i wilgotność w normie nie zajmują miejsca.
// Piętra też nie ma, bo mówi o nim nagłówek grupy.
function RoomCard({
  id,
  name,
  description,
  temperature,
  setpoint,
  acSetpoint,
  humidity,
  status = 'ok',
  devices,
  levels,
  canControl,
  selected,
  unsaved,
  onClick,
}) {
  const reasons = getAlertReasons({ temperature, devices, levels })
  const climate = reasons.length === 0 && getClimateLine({ temperature, setpoint, acSetpoint, devices })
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
          {description && <p className={styles.description}>{description}</p>}
        </div>
        <div className={styles.badges}>
          {status !== 'ok' && (
            <span className={styles.badge} data-status={status}>
              {STATUS_LABEL[status]}
            </span>
          )}
          {/* w wierszu z nazwą, a nie pod spodem: rząd kafelków nie podskakuje przy każdej zmianie */}
          {unsaved && (
            <span className={styles.badge} data-status="unsaved">
              Niezapisane
            </span>
          )}
        </div>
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

      {viewOnly && <p className={styles.viewOnly}>Tylko podgląd</p>}
    </button>
  )
}

export default RoomCard
