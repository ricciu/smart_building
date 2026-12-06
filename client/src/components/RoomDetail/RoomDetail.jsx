import { useState } from 'react'
import Button from '../Button/Button'
import Toggle from '../Toggle/Toggle'
import Slider from '../Slider/Slider'
import styles from './RoomDetail.module.css'

const STATUS_LABEL = { ok: 'Brak alertów', warning: 'Uwaga', alarm: 'Alarm' }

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

function RoomDetail({ room, onSave }) {
  const [form, setForm] = useState(getInitial(room))
  const [message, setMessage] = useState(null)
  const update = (field, value) => setForm({ ...form, [field]: value })

  const allowed = room.canControl || []
  const can = (device) => allowed.includes(device)
  const viewOnly = allowed.length === 0
  const lock = (device) =>
    !can(device) && <span className={styles.lock}>Brak uprawnień</span>

  async function handleSave() {
    setMessage(null)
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
      setMessage({ type: 'ok', text: 'Zapisano' })
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    }
  }

  return (
    <section className={styles.card}>
      <header className={styles.header}>
        <div>
          <h2 className={styles.name}>{room.name}</h2>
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
            onClick={() => update('setpoint', form.setpoint - 1)}
          >
            −
          </button>
          <span className={styles.stepValue}>{form.setpoint}°C</span>
          <button
            className={styles.stepBtn}
            aria-label="Zwiększ temperaturę"
            disabled={!can('heating') || form.setpoint >= 28}
            onClick={() => update('setpoint', form.setpoint + 1)}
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
            <Toggle label="Oświetlenie" checked={form.lightOn} onChange={(v) => update('lightOn', v)} />
          )}
        </div>
        <Slider
          label="Jasność"
          value={form.brightness}
          disabled={!can('light')}
          onChange={(v) => update('brightness', v)}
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
          onChange={(v) => update('blinds', v)}
        />
      </div>

      <hr className={styles.divider} />

      <div className={styles.group}>
        <div className={styles.row}>
          <p className={styles.rowTitle}>Grzejnik</p>
          {lock('heating') || (
            <Toggle label="Grzejnik" checked={form.heatingOn} onChange={(v) => update('heatingOn', v)} />
          )}
        </div>
        <Slider
          label="Moc grzejnika"
          value={form.power}
          disabled={!can('heating')}
          onChange={(v) => update('power', v)}
        />
      </div>

      <div className={styles.row}>
        <p className={styles.rowTitle}>Klimatyzacja</p>
        {lock('ac') || (
          <Toggle label="Klimatyzacja" checked={form.acOn} onChange={(v) => update('acOn', v)} />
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
          onChange={(v) => update('windowOpen', v)}
        />
      </div>

      <hr className={styles.divider} />

      {message && (
        <p className={styles.message} data-type={message.type} role="status">
          {message.text}
        </p>
      )}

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