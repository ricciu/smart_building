import { useState } from 'react'
import Button from '../Button/Button'
import Toggle from '../Toggle/Toggle'
import Slider from '../Slider/Slider'
import { useToast } from '../Toast/useToast'
import styles from './RoomDetail.module.css'

const STATUS_LABEL = { ok: 'Brak alertów', warning: 'Uwaga', alarm: 'Alarm' }

// Jeden wspólny klucz: kolejne toasty z tego formularza podmieniają się nawzajem, więc
// przeciąganie suwaka nie zasypuje ekranu, a zielony toast po zapisie zastępuje
// szare "kliknij Zapisz" (które po zapisie byłoby już nieprawdziwe).
const TOAST_KEY = 'room-form'

function getInitial(room) {
  return {
    setpoint: Number(room.setpoint),
    lightOn: room.devices.light,
    brightness: 70,
    blinds: room.devices.blinds ? 40 : 0,
    heatingOn: room.devices.heating,
    power: 60,
    acOn: room.devices.ac,
    windowOpen: room.devices.window ? 100 : 0,
  }
}

// `embedded`: formularz leży w arkuszu (BottomSheet), który ma własną ramkę i nagłówek
// z nazwą pokoju, więc pomijamy tu ramkę i powtórzony tytuł.
function RoomDetail({ room, onSave, embedded = false }) {
  const [form, setForm] = useState(getInitial(room))
  const toast = useToast()

  // zmiana pola formularza + szary toast "Zmieniono: <co> - <nowa wartość> (kliknij Zapisz)"
  function update(field, value, label, valueText) {
    setForm({ ...form, [field]: value })
    toast.info(`Zmieniono: ${label} - ${valueText} (kliknij Zapisz)`, { key: TOAST_KEY })
  }

  const allowed = room.canControl || []
  const can = (device) => allowed.includes(device)
  const viewOnly = allowed.length === 0
  const lock = (device) =>
    !can(device) && <span className={styles.lock}>Brak uprawnień</span>

  async function handleSave() {
    try {
      await onSave({
        setpoint: form.setpoint,
        devices: {
          light: form.lightOn,
          blinds: form.blinds > 0,
          heating: form.heatingOn,
          ac: form.acOn,
          window: form.windowOpen > 0,
        },
      })
      toast.success(`Zapisano zmiany w: ${room.name}`, { key: TOAST_KEY })
    } catch (err) {
      toast.error(err.message, { key: TOAST_KEY })
    }
  }

  return (
    <section className={styles.card} data-embedded={embedded}>
      <header className={styles.header}>
        <div>
          {!embedded && <h2 className={styles.name}>{room.name}</h2>}
          <p className={styles.sub}>
            {room.floor} · zaktualizowano {new Date().toLocaleTimeString('pl-PL')}
          </p>
        </div>
        <span className={styles.badge} data-status={room.status}>
          {STATUS_LABEL[room.status]}
        </span>
      </header>

      {viewOnly && (
        <p className={styles.note}>Masz tylko podgląd tego pomieszczenia.</p>
      )}

      <div className={styles.readings}>
        <div className={styles.reading}>
          <p className={styles.label}>Temperatura</p>
          <p className={styles.value}>{room.temperature}°C</p>
        </div>
        <div className={styles.reading}>
          <p className={styles.label}>Wilgotność</p>
          <p className={styles.value}>{room.humidity}%</p>
        </div>
      </div>

      <hr className={styles.divider} />

      <div className={styles.row}>
        <div>
          <p className={styles.rowTitle}>Temperatura zadana</p>
          <p className={styles.label}>Zakres 16–28°C</p>
          {lock('heating')}
        </div>
        <div className={styles.stepper}>
          <button
            className={styles.stepBtn}
            aria-label="Zmniejsz temperaturę"
            disabled={!can('heating') || form.setpoint <= 16}
            onClick={() => update('setpoint', form.setpoint - 1, 'Temperatura zadana', `${form.setpoint - 1}°C`)}
          >
            −
          </button>
          <span className={styles.stepValue}>{form.setpoint}°C</span>
          <button
            className={styles.stepBtn}
            aria-label="Zwiększ temperaturę"
            disabled={!can('heating') || form.setpoint >= 28}
            onClick={() => update('setpoint', form.setpoint + 1, 'Temperatura zadana', `${form.setpoint + 1}°C`)}
          >
            +
          </button>
        </div>
      </div>

      <hr className={styles.divider} />

      <div className={styles.group}>
        <div className={styles.row}>
          <p className={styles.rowTitle}>Oświetlenie</p>
          {lock('light') || (
            <Toggle
              label="Oświetlenie"
              checked={form.lightOn}
              onChange={(v) => update('lightOn', v, 'Oświetlenie', v ? 'włączone' : 'wyłączone')}
            />
          )}
        </div>
        <Slider
          label="Jasność"
          value={form.brightness}
          disabled={!can('light')}
          onChange={(v) => update('brightness', v, 'Jasność', `${v}%`)}
        />
      </div>

      <div className={styles.group}>
        <div className={styles.row}>
          <p className={styles.rowTitle}>Rolety</p>
          {lock('blinds')}
        </div>
        <Slider
          label="Rolety odsłonięte"
          value={form.blinds}
          disabled={!can('blinds')}
          onChange={(v) => update('blinds', v, 'Rolety odsłonięte', `${v}%`)}
        />
      </div>

      <hr className={styles.divider} />

      <div className={styles.group}>
        <div className={styles.row}>
          <p className={styles.rowTitle}>Grzejnik</p>
          {lock('heating') || (
            <Toggle
              label="Grzejnik"
              checked={form.heatingOn}
              onChange={(v) => update('heatingOn', v, 'Grzejnik', v ? 'włączony' : 'wyłączony')}
            />
          )}
        </div>
        <Slider
          label="Moc grzejnika"
          value={form.power}
          disabled={!can('heating')}
          onChange={(v) => update('power', v, 'Moc grzejnika', `${v}%`)}
        />
      </div>

      <div className={styles.row}>
        <p className={styles.rowTitle}>Klimatyzacja</p>
        {lock('ac') || (
          <Toggle
            label="Klimatyzacja"
            checked={form.acOn}
            onChange={(v) => update('acOn', v, 'Klimatyzacja', v ? 'włączona' : 'wyłączona')}
          />
        )}
      </div>

      <div className={styles.group}>
        <div className={styles.row}>
          <p className={styles.rowTitle}>Okno</p>
          {lock('window')}
        </div>
        <Slider
          label="Otwarcie okna"
          value={form.windowOpen}
          disabled={!can('window')}
          onChange={(v) => update('windowOpen', v, 'Otwarcie okna', `${v}%`)}
        />
      </div>

      <hr className={styles.divider} />

      <div className={styles.actions}>
        <Button variant="neutral" disabled={viewOnly} onClick={() => setForm(getInitial(room))}>
          Anuluj
        </Button>
        <Button disabled={viewOnly} onClick={handleSave}>
          Zapisz
        </Button>
      </div>
    </section>
  )
}

export default RoomDetail