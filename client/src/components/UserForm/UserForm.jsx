import { useId, useState } from 'react'
import Button from '../Button/Button'
import ConfirmDialog from '../ConfirmDialog/ConfirmDialog'
import { useToast } from '../Toast/useToast'
import { DEVICE_LABELS, DEVICE_KEYS } from './deviceLabels'
import styles from './UserForm.module.css'

// Tryb dostępu do jednego pomieszczenia. Zapisujemy go jawnie (a nie wyprowadzamy z liczby
// zaznaczonych urządzeń), żeby odznaczenie ostatniego urządzenia nie zwijało listy pod palcem.
const ACCESS_MODES = [
  { value: 'none', label: 'Brak dostępu' },
  { value: 'view', label: 'Tylko podgląd' },
  { value: 'control', label: 'Sterowanie' },
]

function getInitialPerms(user) {
  const map = {}
  if (Array.isArray(user?.rooms)) {
    user.rooms.forEach((r) => {
      map[r.roomId] = { mode: r.devices.length > 0 ? 'control' : 'view', devices: r.devices }
    })
  }
  return map
}

// `embedded`: formularz leży w arkuszu (BottomSheet), który ma własną ramkę i tytuł,
// więc pomijamy tu ramkę karty i powtórzony nagłówek.
function UserForm({ user, rooms, isSelf, onSave, onCancel, embedded = false }) {
  const uid = useId()
  const isNew = !user
  const [form, setForm] = useState(() => ({
    displayName: user?.displayName ?? '',
    login: '',
    password: '',
    role: user?.role ?? 'user',
  }))
  const [perms, setPerms] = useState(() => getInitialPerms(user))
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [confirmBlock, setConfirmBlock] = useState(false)

  const setField = (field, value) => setForm({ ...form, [field]: value })
  const modeOf = (roomId) => perms[roomId]?.mode ?? 'none'

  function setMode(roomId, mode) {
    setPerms((prev) => {
      const current = prev[roomId]?.devices ?? []
      // pierwsze przejście na "Sterowanie" zaznacza wszystkie urządzenia (łatwiej odznaczyć niż zaznaczyć pięć)
      const devices = mode === 'control' ? (current.length > 0 ? current : DEVICE_KEYS) : []
      return { ...prev, [roomId]: { mode, devices } }
    })
  }

  function toggleDevice(roomId, device, checked) {
    setPerms((prev) => {
      const current = prev[roomId]?.devices ?? []
      const devices = checked ? [...current, device] : current.filter((d) => d !== device)
      return { ...prev, [roomId]: { mode: 'control', devices } }
    })
  }

  // skróty: ten sam tryb dla wszystkich pomieszczeń naraz
  function applyPreset(mode) {
    const next = {}
    if (mode !== 'none') {
      rooms.forEach((room) => {
        next[room.id] = { mode, devices: mode === 'control' ? DEVICE_KEYS : [] }
      })
    }
    setPerms(next)
  }

  async function run(payload, okText) {
    setBusy(true)
    try {
      await onSave(payload)
      toast.success(okText)
      setForm((f) => ({ ...f, password: '' }))
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  // Blokada wylogowuje tę osobę przy następnym zapytaniu, więc pytamy; odblokowanie działa od razu.
  async function handleBlock() {
    await run(
      { blocked: !user.blocked },
      `${user.blocked ? 'Odblokowano' : 'Zablokowano'} konto: ${user.displayName}`
    )
    setConfirmBlock(false)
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
              .filter((room) => modeOf(room.id) !== 'none')
              .map((room) => ({
                roomId: room.id,
                devices: modeOf(room.id) === 'control' ? perms[room.id].devices : [],
              })),
    }
    if (isNew) {
      payload.login = form.login.trim()
      payload.password = form.password
    } else if (form.password) {
      payload.password = form.password
    }
    run(payload, isNew ? `Dodano konto: ${payload.displayName}` : `Zapisano konto: ${payload.displayName}`)
  }

  return (
    <form className={styles.form} data-embedded={embedded} onSubmit={handleSubmit}>
      {!embedded && <h2 className={styles.title}>{isNew ? 'Nowy użytkownik' : 'Edytuj konto'}</h2>}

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
          <option value="user">Użytkownik</option>
          <option value="admin">Administrator</option>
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
            Dla każdego pomieszczenia wybierz: brak dostępu, sam podgląd albo sterowanie wskazanymi
            urządzeniami.
          </p>

          <div className={styles.presets} role="group" aria-label="Skróty uprawnień">
            <Button type="button" variant="neutral" onClick={() => applyPreset('control')}>
              Wszystko: sterowanie
            </Button>
            <Button type="button" variant="neutral" onClick={() => applyPreset('view')}>
              Wszystko: podgląd
            </Button>
            <Button type="button" variant="neutral" onClick={() => applyPreset('none')}>
              Wyczyść
            </Button>
          </div>

          {rooms.map((room) => {
            const mode = modeOf(room.id)
            const selectId = `${uid}-access-${room.id}`
            return (
              <div key={room.id} className={styles.roomRow}>
                <div className={styles.roomHead}>
                  <label className={styles.roomName} htmlFor={selectId}>
                    {room.name}{' '}
                    {room.floor && <span className={styles.floor}>· {room.floor}</span>}
                  </label>
                  <select
                    id={selectId}
                    className={styles.access}
                    value={mode}
                    onChange={(e) => setMode(room.id, e.target.value)}
                  >
                    {ACCESS_MODES.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                {mode === 'control' && (
                  <>
                    <div className={styles.devices} role="group" aria-label={`Urządzenia: ${room.name}`}>
                      {DEVICE_KEYS.map((device) => (
                        <label key={device} className={styles.device}>
                          <input
                            type="checkbox"
                            checked={perms[room.id].devices.includes(device)}
                            onChange={(e) => toggleDevice(room.id, device, e.target.checked)}
                          />
                          {DEVICE_LABELS[device]}
                        </label>
                      ))}
                    </div>
                    {perms[room.id].devices.length === 0 && (
                      <p className={styles.note}>Bez zaznaczonych urządzeń ta osoba ma tylko podgląd.</p>
                    )}
                  </>
                )}
              </div>
            )
          })}
        </fieldset>
      )}

      {/* z dala od "Zapisz"; własnego konta nie można zablokować */}
      {!isNew && !isSelf && (
        <div className={styles.block}>
          <p className={styles.note}>
            {user.blocked
              ? 'To konto jest zablokowane i nie może się zalogować.'
              : 'Zablokowana osoba od razu traci dostęp. Konto i uprawnienia zostają.'}
          </p>
          <Button
            type="button"
            variant="neutral"
            disabled={busy}
            onClick={() => (user.blocked ? handleBlock() : setConfirmBlock(true))}
          >
            {user.blocked ? 'Odblokuj konto' : 'Zablokuj konto…'}
          </Button>
        </div>
      )}

      {confirmBlock && (
        <ConfirmDialog
          title={`Zablokować konto: ${user.displayName}?`}
          confirmLabel="Zablokuj"
          danger
          busy={busy}
          onConfirm={handleBlock}
          onCancel={() => setConfirmBlock(false)}
        >
          <p>Ta osoba od razu straci dostęp do aplikacji. Konto możesz później odblokować.</p>
        </ConfirmDialog>
      )}

      {/* Przyciski zostają na dole widocznego obszaru (sticky), więc "Zapisz" nie ucieka pod długą listą. */}
      <div className={styles.actions}>
        {/* w arkuszu zamyka go już "×" w nagłówku, więc drugi przycisk tylko zabierałby miejsce */}
        {!embedded && (
          <Button type="button" variant="neutral" onClick={onCancel}>
            Zamknij
          </Button>
        )}
        <Button type="submit" disabled={busy}>
          {isNew ? 'Dodaj konto' : 'Zapisz'}
        </Button>
      </div>
    </form>
  )
}

export default UserForm
