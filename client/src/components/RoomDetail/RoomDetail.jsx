import { useState } from 'react'
import Button from '../Button/Button'
import Toggle from '../Toggle/Toggle'
import Slider from '../Slider/Slider'
import { useToast } from '../Toast/useToast'
import styles from './RoomDetail.module.css'

const STATUS_LABEL = { ok: 'Brak alertów', warning: 'Uwaga', alarm: 'Alarm' }

// Po włączeniu urządzenia z poziomem 0% (np. światło o jasności 0) ustawiamy sensowną
// wartość, żeby "włączone" faktycznie coś robiło.
const DEFAULT_LEVEL = { brightness: 70, power: 60 }

// Jeden klucz: toast po zapisie (sukces albo błąd) podmienia poprzedni, zamiast się nawarstwiać.
const TOAST_KEY = 'room-form'

// Wartości wyjściowe formularza to to, co jest teraz w budynku (łącznie z poziomami suwaków).
function getInitial(room) {
  const levels = room.levels ?? {}
  return {
    setpoint: Number(room.setpoint),
    lightOn: room.devices.light,
    brightness: levels.brightness ?? 0,
    blinds: levels.blinds ?? (room.devices.blinds ? 100 : 0),
    heatingOn: room.devices.heating,
    power: levels.power ?? 0,
    acOn: room.devices.ac,
    windowOpen: levels.window ?? (room.devices.window ? 100 : 0),
  }
}

function formatUpdated(iso) {
  const date = iso ? new Date(iso) : null
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleTimeString('pl-PL') : null
}

// `embedded`: formularz leży w arkuszu (BottomSheet), który ma własną ramkę i nagłówek
// z nazwą pokoju, więc pomijamy tu ramkę i powtórzony tytuł.
function RoomDetail({ room, onSave, embedded = false }) {
  // Trzymamy tylko to, co użytkownik zmienił (`edits`); reszta pola pochodzi z aktualnych
  // danych pokoju. Dzięki temu odświeżenie co 10 s nie zostawia w formularzu nieaktualnych
  // wartości, a "niezapisane zmiany" oznaczają dokładnie to, co użytkownik ruszył.
  const base = getInitial(room)
  const [edits, setEdits] = useState({})
  const [saving, setSaving] = useState(false)
  const toast = useToast()
  const form = { ...base, ...edits }
  const dirty = Object.keys(edits).length > 0

  // zmiana pól formularza; wartość równa tej w budynku przestaje być "zmianą"
  function change(patch) {
    setEdits((prev) => {
      const next = { ...prev, ...patch }
      for (const key of Object.keys(patch)) if (next[key] === base[key]) delete next[key]
      return next
    })
  }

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
  const lock = (device) =>
    !can(device) && <span className={styles.lock}>Brak uprawnień</span>

  async function handleSave() {
    setSaving(true)
    try {
      await onSave({
        setpoint: form.setpoint,
        devices: { light: form.lightOn, heating: form.heatingOn, ac: form.acOn },
        levels: {
          brightness: form.brightness,
          power: form.power,
          blinds: form.blinds,
          window: form.windowOpen,
        },
      })
      setEdits({})
      toast.success(`Zapisano zmiany w: ${room.name}`, { key: TOAST_KEY })
    } catch (err) {
      toast.error(err.message, { key: TOAST_KEY })
    } finally {
      setSaving(false)
    }
  }

  const updated = formatUpdated(room.updatedAt)

  return (
    <section className={styles.card} data-embedded={embedded}>
      <header className={styles.header}>
        <div>
          {!embedded && <h2 className={styles.name}>{room.name}</h2>}
          <p className={styles.sub}>
            {room.floor}
            {updated && ` · zaktualizowano ${updated}`}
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
            type="button"
            className={styles.stepBtn}
            aria-label="Zmniejsz temperaturę"
            disabled={!can('heating') || form.setpoint <= 16}
            onClick={() => change({ setpoint: form.setpoint - 1 })}
          >
            −
          </button>
          <span className={styles.stepValue}>{form.setpoint}°C</span>
          <button
            type="button"
            className={styles.stepBtn}
            aria-label="Zwiększ temperaturę"
            disabled={!can('heating') || form.setpoint >= 28}
            onClick={() => change({ setpoint: form.setpoint + 1 })}
          >
            +
          </button>
        </div>
      </div>

      <hr className={styles.divider} />

      <div className={styles.group}>
        <div className={styles.row}>
          <p className={styles.rowTitle}>Światło</p>
          {lock('light') || <Toggle label="Światło" checked={form.lightOn} onChange={toggleLight} />}
        </div>
        <Slider
          label="Jasność"
          value={form.brightness}
          disabled={!can('light') || !form.lightOn}
          onChange={(v) => change({ brightness: v })}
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
          onChange={(v) => change({ blinds: v })}
        />
      </div>

      <hr className={styles.divider} />

      <div className={styles.group}>
        <div className={styles.row}>
          <p className={styles.rowTitle}>Ogrzewanie</p>
          {lock('heating') || (
            <Toggle label="Ogrzewanie" checked={form.heatingOn} onChange={toggleHeating} />
          )}
        </div>
        <Slider
          label="Moc ogrzewania"
          value={form.power}
          disabled={!can('heating') || !form.heatingOn}
          onChange={(v) => change({ power: v })}
        />
      </div>

      <div className={styles.row}>
        <p className={styles.rowTitle}>Klimatyzacja</p>
        {lock('ac') || (
          <Toggle label="Klimatyzacja" checked={form.acOn} onChange={(v) => change({ acOn: v })} />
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
          onChange={(v) => change({ windowOpen: v })}
        />
      </div>

      {/* Stopka zostaje na dole widocznego obszaru (sticky), więc "Zapisz" nie ucieka pod długą listą. */}
      {!viewOnly && (
        <div className={styles.footer}>
          <p className={styles.dirty} role="status">
            {dirty ? 'Niezapisane zmiany' : ''}
          </p>
          <div className={styles.actions}>
            <Button variant="neutral" disabled={!dirty || saving} onClick={() => setEdits({})}>
              Anuluj
            </Button>
            <Button disabled={!dirty || saving} onClick={handleSave}>
              {saving ? 'Zapisywanie…' : 'Zapisz'}
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}

export default RoomDetail
