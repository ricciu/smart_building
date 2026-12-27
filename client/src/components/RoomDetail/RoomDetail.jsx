import { useRef, useState } from 'react'
import Button from '../Button/Button'
import Toggle from '../Toggle/Toggle'
import Slider from '../Slider/Slider'
import { DEVICES } from '../DeviceIndicator/devices'
import RemedyButtons from '../RemedyButtons/RemedyButtons'
import { useToast } from '../Toast/useToast'
import { useRooms } from '../../data/useRooms'
import { DEVICE_LABELS, DEVICE_KEYS } from '../UserForm/deviceLabels'
import { getAlertReasons } from '../../utils/alerts'
import { formatTemp } from '../../utils/climate'
import { describeRoom } from '../../utils/rooms'
import { getEdits, getInitial } from '../../utils/roomForm'
import thermometer from '../../assets/icons/thermometer.svg'
import styles from './RoomDetail.module.css'

const LEVEL_LABEL = { warning: 'Uwaga', alarm: 'Alarm' }

// zakres obu temperatur docelowych w API budynku
const MIN_TEMP = 16
const MAX_TEMP = 28

// Po włączeniu urządzenia z poziomem 0% (np. światło o jasności 0) ustawiamy sensowną
// wartość, żeby "włączone" faktycznie coś robiło.
const DEFAULT_LEVEL = { brightness: 70, power: 60 }

// Jeden klucz: toast po zapisie (sukces albo błąd) podmienia poprzedni, zamiast się nawarstwiać.
const TOAST_KEY = 'room-form'

// Pozycja 0–100 słowami: 0% przy rolecie albo oknie nie mówi, który koniec jest który.
const blindsText = (value) =>
  value === 0 ? 'zasłonięte' : value === 100 ? 'odsłonięte' : `odsłonięte w ${value}%`
const windowText = (value) => (value === 0 ? 'zamknięte' : `otwarte w ${value}%`)

// Ta sama ikona co na kafelku pokoju. Kolorowa = włączone albo otwarte, szara = wyłączone; pokazuje
// stan z formularza, więc zmienia się od razu, jeszcze przed zapisem. Nazwa stoi obok, stąd pusty alt.
function DeviceIcon({ type, on }) {
  return <img className={styles.icon} data-on={on} src={DEVICES[type].icon} alt="" width="20" height="20" />
}

// Temperatura docelowa z przyciskami − i +. `name` w bierniku trafia do nazw przycisków.
function TempStepper({ name, value, disabled, onChange }) {
  return (
    <div className={styles.stepper}>
      <button
        type="button"
        className={styles.stepBtn}
        aria-label={`Zmniejsz ${name}`}
        disabled={disabled || value <= MIN_TEMP}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <output className={styles.stepValue}>{value}°C</output>
      <button
        type="button"
        className={styles.stepBtn}
        aria-label={`Zwiększ ${name}`}
        disabled={disabled || value >= MAX_TEMP}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  )
}

// `embedded`: formularz leży w arkuszu (BottomSheet), który ma własną ramkę i nagłówek
// z nazwą pokoju, więc pomijamy tu ramkę i powtórzony tytuł.
function RoomDetail({ room, onSave, embedded = false }) {
  // Trzymamy tylko to, co użytkownik zmienił (`edits`, w kontekście, więc przetrwa zmianę pokoju);
  // reszta pól pochodzi z aktualnych danych pokoju. Dzięki temu odświeżenie co 10 s nie zostawia w formularzu nieaktualnych
  // wartości, a "niezapisane zmiany" oznaczają dokładnie to, co użytkownik ruszył.
  const base = getInitial(room)
  const { drafts, updateDraft } = useRooms()
  const edits = getEdits(room, drafts[room.id])
  const [saving, setSaving] = useState(false)
  const toast = useToast()
  const cardRef = useRef(null)
  const reasons = getAlertReasons(room)
  const subtitle = describeRoom(room)
  const form = { ...base, ...edits }
  const dirty = Object.keys(edits).length > 0

  function change(patch) {
    updateDraft(room, (draft) => ({ ...draft, ...patch }))
  }
  const discard = () => updateDraft(room, () => ({}))
  // przyciski naprawy i zapisu znikają po użyciu, więc focus przechodzi na formularz
  const focusForm = () => cardRef.current?.focus()

  function toggleLight(on) {
    change({
      lightOn: on,
      ...(on && form.brightness === 0 ? { brightness: DEFAULT_LEVEL.brightness } : {}),
    })
  }

  function toggleHeating(on) {
    change({
      heatingOn: on,
      ...(on && form.power === 0 ? { power: DEFAULT_LEVEL.power } : {}),
    })
  }

  const allowed = room.canControl || []
  const can = (device) => allowed.includes(device)
  const viewOnly = allowed.length === 0
  const locked = DEVICE_KEYS.filter((device) => !can(device)).map((device) => DEVICE_LABELS[device].toLowerCase())

  async function handleSave() {
    setSaving(true)
    try {
      await onSave({
        setpoint: form.setpoint,
        acSetpoint: form.acSetpoint,
        devices: { light: form.lightOn, heating: form.heatingOn, ac: form.acOn },
        levels: {
          brightness: form.brightness,
          power: form.power,
          blinds: form.blinds,
          window: form.windowOpen,
        },
      })
      discard()
      focusForm()
      toast.success(`Zapisano zmiany w: ${room.name}`, { key: TOAST_KEY })
    } catch (err) {
      toast.error(err.message, { key: TOAST_KEY })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section ref={cardRef} tabIndex={-1} className={styles.card} data-embedded={embedded}>
      {(!embedded || subtitle) && (
        <header>
          {!embedded && <h2 className={styles.name}>{room.name}</h2>}
          {subtitle && <p className={styles.sub}>{subtitle}</p>}
        </header>
      )}

      {/* przyczyna alertu i naprawa tam, gdzie użytkownik już jest */}
      {reasons.length > 0 && (
        <div className={styles.problem} data-status={room.status}>
          <ul className={styles.reasons}>
            {reasons.map((reason) => (
              <li key={reason.code}>
                {LEVEL_LABEL[reason.level]}: {reason.text}
              </li>
            ))}
          </ul>
          <RemedyButtons room={room} primary onFixed={focusForm} />
        </div>
      )}

      {viewOnly && (
        <p className={styles.note}>Masz tylko podgląd tego pomieszczenia.</p>
      )}

      {!viewOnly && locked.length > 0 && (
        <p className={styles.note}>Bez uprawnień do sterowania: {locked.join(', ')}.</p>
      )}

      <div className={styles.readings}>
        <div>
          <p className={styles.label}>Temperatura</p>
          <p className={styles.value}>{formatTemp(room.temperature)}</p>
        </div>
        <div>
          <p className={styles.label}>Wilgotność</p>
          <p className={styles.value}>{room.humidity}%</p>
        </div>
      </div>

      <div className={styles.controls}>
        <div className={styles.row}>
          <img className={styles.iconNeutral} src={thermometer} alt="" width="20" height="20" />
          <p className={styles.rowTitle}>Grzanie do</p>
          <TempStepper
            name="temperaturę grzania"
            value={form.setpoint}
            disabled={!can('heating')}
            onChange={(v) => change({ setpoint: v })}
          />
        </div>

        <div className={styles.group}>
          <div className={styles.row}>
            <DeviceIcon type="light" on={form.lightOn} />
            <p className={styles.rowTitle}>Światło</p>
            {form.lightOn && <span className={styles.level}>{form.brightness}%</span>}
            <Toggle label="Światło" checked={form.lightOn} disabled={!can('light')} onChange={toggleLight} />
          </div>
          {form.lightOn && (
            <Slider
              label="Jasność światła"
              value={form.brightness}
              disabled={!can('light')}
              onChange={(v) => change({ brightness: v })}
            />
          )}
        </div>

        <div className={styles.group}>
          <div className={styles.row}>
            <DeviceIcon type="heating" on={form.heatingOn} />
            <p className={styles.rowTitle}>Ogrzewanie</p>
            {form.heatingOn && <span className={styles.level}>{form.power}%</span>}
            <Toggle
              label="Ogrzewanie"
              checked={form.heatingOn}
              disabled={!can('heating')}
              onChange={toggleHeating}
            />
          </div>
          {form.heatingOn && (
            <Slider
              label="Moc ogrzewania"
              value={form.power}
              disabled={!can('heating')}
              onChange={(v) => change({ power: v })}
            />
          )}
        </div>

        <div className={styles.group}>
          <div className={styles.row}>
            <DeviceIcon type="ac" on={form.acOn} />
            <p className={styles.rowTitle}>Klimatyzacja</p>
            <Toggle
              label="Klimatyzacja"
              checked={form.acOn}
              disabled={!can('ac')}
              onChange={(v) => change({ acOn: v })}
            />
          </div>
          {form.acOn && (
            <div className={`${styles.row} ${styles.subRow}`}>
              <p className={styles.subTitle}>Chłodzenie do</p>
              <TempStepper
                name="temperaturę chłodzenia"
                value={form.acSetpoint}
                disabled={!can('ac')}
                onChange={(v) => change({ acSetpoint: v })}
              />
            </div>
          )}
        </div>

        <div className={styles.group}>
          <div className={styles.row}>
            <DeviceIcon type="blinds" on={form.blinds > 0} />
            <p className={styles.rowTitle}>Rolety</p>
            <span className={styles.level}>{blindsText(form.blinds)}</span>
          </div>
          <Slider
            label="Odsłonięcie rolet"
            value={form.blinds}
            valueText={blindsText(form.blinds)}
            disabled={!can('blinds')}
            onChange={(v) => change({ blinds: v })}
          />
        </div>

        <div className={styles.group}>
          <div className={styles.row}>
            <DeviceIcon type="window" on={form.windowOpen > 0} />
            <p className={styles.rowTitle}>Okno</p>
            <span className={styles.level}>{windowText(form.windowOpen)}</span>
          </div>
          <Slider
            label="Otwarcie okna"
            value={form.windowOpen}
            valueText={windowText(form.windowOpen)}
            disabled={!can('window')}
            onChange={(v) => change({ windowOpen: v })}
          />
        </div>

      </div>

      {/* Stopka pojawia się dopiero przy zmianach i zostaje na dole widocznego obszaru (sticky).
          Region statusu istnieje zawsze, żeby czytnik ekranu ogłosił jej pojawienie się. */}
      <div className={dirty ? styles.footer : styles.footerIdle}>
        <p className={styles.dirty} role="status">
          {dirty ? 'Niezapisane zmiany' : ''}
        </p>
        {dirty && (
          <div className={styles.actions}>
            <Button
              variant="neutral"
              disabled={saving}
              onClick={() => {
                discard()
                focusForm()
              }}
            >
              Anuluj
            </Button>
            <Button disabled={saving} onClick={handleSave}>
              {saving ? 'Zapisywanie…' : 'Zapisz'}
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}

export default RoomDetail
