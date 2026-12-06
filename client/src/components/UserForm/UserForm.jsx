import { useState } from 'react'
import Button from '../Button/Button'
import { DEVICE_LABELS, DEVICE_KEYS } from './deviceLabels'
import styles from './UserForm.module.css'

function UserForm({ user, rooms, isSelf, onSave, onCancel }) {
  const isNew = !user
  const [form, setForm] = useState(() => ({
    displayName: user?.displayName ?? '',
    login: '',
    password: '',
    role: user?.role ?? 'user',
  }))
  const [perms, setPerms] = useState(() => {
    const map = {}
    if (Array.isArray(user?.rooms)) {
      user.rooms.forEach((r) => {
        map[r.roomId] = { access: true, devices: r.devices }
      })
    }
    return map
  })
  const [message, setMessage] = useState(null)
  const [busy, setBusy] = useState(false)

  const setField = (field, value) => setForm({ ...form, [field]: value })

  function toggleAccess(roomId, checked) {
    setPerms({ ...perms, [roomId]: { access: checked, devices: perms[roomId]?.devices ?? [] } })
  }

  function toggleDevice(roomId, device, checked) {
    const current = perms[roomId]?.devices ?? []
    const devices = checked ? [...current, device] : current.filter((d) => d !== device)
    setPerms({ ...perms, [roomId]: { access: true, devices } })
  }

  async function run(payload, okText) {
    setMessage(null)
    setBusy(true)
    try {
      await onSave(payload)
      setMessage({ type: 'ok', text: okText })
      setForm((f) => ({ ...f, password: '' }))
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setBusy(false)
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    const payload = {
      displayName: form.displayName.trim(),
      role: form.role,
      rooms:
        form.role === 'admin'
          ? 'all'
          : rooms
              .filter((room) => perms[room.id]?.access)
              .map((room) => ({ roomId: room.id, devices: perms[room.id].devices })),
    }
    if (isNew) {
      payload.login = form.login.trim()
      payload.password = form.password
    } else if (form.password) {
      payload.password = form.password
    }
    run(payload, 'Zapisano')
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <h2 className={styles.title}>{isNew ? 'Nowy domownik' : 'Edytuj konto'}</h2>

      <label className={styles.field}>
        Nazwa wyświetlana
        <input
          value={form.displayName}
          maxLength={30}
          required
          onChange={(e) => setField('displayName', e.target.value)}
        />
      </label>

      {isNew && (
        <label className={styles.field}>
          Login
          <input
            value={form.login}
            required
            autoComplete="off"
            onChange={(e) => setField('login', e.target.value)}
          />
        </label>
      )}

      <label className={styles.field}>
        {isNew ? 'Hasło (min. 6 znaków)' : 'Nowe hasło (zostaw puste, aby nie zmieniać)'}
        <input
          type="password"
          value={form.password}
          required={isNew}
          autoComplete="new-password"
          onChange={(e) => setField('password', e.target.value)}
        />
      </label>

      <label className={styles.field}>
        Rola
        <select value={form.role} onChange={(e) => setField('role', e.target.value)}>
          <option value="user">Użytkownik (przegląd i sterowanie według uprawnień)</option>
          <option value="admin">Administrator (zarządzanie budynkiem i kontami)</option>
        </select>
      </label>

      {form.role === 'admin' ? (
        <p className={styles.note}>
          Administrator ma dostęp do wszystkich pomieszczeń i urządzeń oraz zarządza kontami.
        </p>
      ) : (
        <fieldset className={styles.perms}>
          <legend>Dostęp do pomieszczeń</legend>
          <p className={styles.note}>
            Zaznacz pomieszczenie, a potem urządzenia, którymi ta osoba może sterować. Bez
            zaznaczonych urządzeń ma tylko podgląd.
          </p>
          {rooms.map((room) => {
            const entry = perms[room.id]
            const access = Boolean(entry?.access)
            return (
              <div key={room.id} className={styles.roomRow}>
                <label className={styles.roomName}>
                  <input
                    type="checkbox"
                    checked={access}
                    onChange={(e) => toggleAccess(room.id, e.target.checked)}
                  />
                  {room.name}
                </label>
                <div className={styles.devices}>
                  {DEVICE_KEYS.map((device) => (
                    <label key={device} className={styles.device}>
                      <input
                        type="checkbox"
                        disabled={!access}
                        checked={access && entry.devices.includes(device)}
                        onChange={(e) => toggleDevice(room.id, device, e.target.checked)}
                      />
                      {DEVICE_LABELS[device]}
                    </label>
                  ))}
                </div>
              </div>
            )
          })}
        </fieldset>
      )}

      {message && (
        <p className={styles.message} data-type={message.type} role="status">
          {message.text}
        </p>
      )}

      <div className={styles.actions}>
        {!isNew && (
          <Button
            type="button"
            variant="neutral"
            disabled={busy || isSelf}
            onClick={() =>
              run({ blocked: !user.blocked }, user.blocked ? 'Konto odblokowane' : 'Konto zablokowane')
            }
          >
            {user.blocked ? 'Odblokuj konto' : 'Zablokuj konto'}
          </Button>
        )}
        <Button type="button" variant="neutral" onClick={onCancel}>
          Zamknij
        </Button>
        <Button type="submit" disabled={busy}>
          {isNew ? 'Dodaj konto' : 'Zapisz'}
        </Button>
      </div>
    </form>
  )
}

export default UserForm