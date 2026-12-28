import { useEffect, useId, useLayoutEffect, useState } from 'react'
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

// To, co trafia do API. Urządzenia w stałej kolejności, żeby porównanie ze stanem zapisanym nie
// zależało od kolejności klikania.
function toAccess({ displayName, role }, perms, rooms) {
  return {
    displayName: displayName.trim(),
    role,
    rooms:
      role === 'admin'
        ? 'all'
        : rooms
            .filter((room) => (perms[room.id]?.mode ?? 'none') !== 'none')
            .map((room) => ({
              roomId: room.id,
              devices:
                perms[room.id].mode === 'control'
                  ? DEVICE_KEYS.filter((key) => perms[room.id].devices.includes(key))
                  : [],
            })),
  }
}

// `embedded`: formularz leży w arkuszu (BottomSheet), który ma własną ramkę i tytuł,
// więc pomijamy tu ramkę karty i powtórzony nagłówek.
function UserForm({ user, rooms, isSelf, onSave, onDelete, onCancel, onDirtyChange, embedded = false }) {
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
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [fieldError, setFieldError] = useState(null) // { field, message } z odpowiedzi serwera

  const fieldId = (field) => `${uid}-${field}`
  // błąd przy polu zamiast w znikającym toaście; focus od razu na polu do poprawienia
  useEffect(() => {
    if (fieldError) document.getElementById(`${uid}-${fieldError.field}`)?.focus()
  }, [fieldError, uid])

  const errorProps = (field) =>
    fieldError?.field === field
      ? { 'aria-invalid': true, 'aria-describedby': `${fieldId(field)}-error` }
      : {}
  const renderError = (field) =>
    fieldError?.field === field && (
      <p id={`${fieldId(field)}-error`} className={styles.error} role="alert">
        {fieldError.message}
      </p>
    )

  const saved = { displayName: user?.displayName ?? '', role: user?.role ?? 'user' }
  const dirty =
    form.password !== '' ||
    form.login !== '' ||
    JSON.stringify(toAccess(form, perms, rooms)) !==
      JSON.stringify(toAccess(saved, getInitialPerms(user), rooms))
  // layout effect: rodzic wie o zmianach, zanim użytkownik zdąży nacisnąć cokolwiek dalej
  useLayoutEffect(() => {
    onDirtyChange(dirty)
    return () => onDirtyChange(false)
  }, [dirty, onDirtyChange])

  function setField(field, value) {
    setForm({ ...form, [field]: value })
    if (fieldError?.field === field) setFieldError(null)
  }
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
    setFieldError(null)
    try {
      await onSave(payload)
      toast.success(okText)
      setForm((f) => ({ ...f, password: '' }))
      setShowPassword(false)
    } catch (err) {
      if (err.field) setFieldError({ field: err.field, message: err.message })
      else toast.error(err.message)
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

  async function handleDelete() {
    setBusy(true)
    try {
      await onDelete() // po udanym usunięciu rodzic zamyka ten formularz
      toast.success(`Usunięto konto: ${user.displayName}`)
    } catch (err) {
      toast.error(err.message)
      setConfirmDelete(false)
    } finally {
      setBusy(false)
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    const payload = toAccess(form, perms, rooms)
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

      <div className={styles.field}>
        <label htmlFor={fieldId('displayName')}>Nazwa wyświetlana</label>
        <input
          id={fieldId('displayName')}
          value={form.displayName}
          maxLength={30}
          required
          onChange={(e) => setField('displayName', e.target.value)}
          {...errorProps('displayName')}
        />
        {renderError('displayName')}
      </div>

      {isNew ? (
        <div className={styles.field}>
          <label htmlFor={fieldId('login')}>Login (3–20 znaków: litery bez polskich, cyfry, _)</label>
          <input
            id={fieldId('login')}
            value={form.login}
            required
            pattern="[A-Za-z0-9_]{3,20}"
            title="Od 3 do 20 znaków: litery bez polskich, cyfry i _"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            onChange={(e) => setField('login', e.target.value)}
            {...errorProps('login')}
          />
          {renderError('login')}
        </div>
      ) : (
        <p className={styles.login}>
          Login: <strong>{user.login}</strong>
        </p>
      )}

      <div className={styles.field}>
        <label htmlFor={fieldId('password')}>
          {isNew ? 'Hasło (min. 6 znaków)' : 'Nowe hasło (min. 6 znaków; puste = bez zmian)'}
        </label>
        <div className={styles.passwordWrap}>
          <input
            id={fieldId('password')}
            type={showPassword ? 'text' : 'password'}
            value={form.password}
            required={isNew}
            minLength={6}
            autoComplete="new-password"
            autoCapitalize="none"
            spellCheck={false}
            onChange={(e) => setField('password', e.target.value)}
            {...errorProps('password')}
          />
          <button
            type="button"
            className={styles.reveal}
            aria-pressed={showPassword}
            aria-label={showPassword ? 'Ukryj hasło' : 'Pokaż hasło'}
            onClick={() => setShowPassword((shown) => !shown)}
          >
            {showPassword ? 'Ukryj' : 'Pokaż'}
          </button>
        </div>
        {renderError('password')}
      </div>

      <div className={styles.field}>
        <label htmlFor={fieldId('role')}>Rola</label>
        <select
          id={fieldId('role')}
          value={form.role}
          onChange={(e) => setField('role', e.target.value)}
          {...errorProps('role')}
        >
          <option value="user">Użytkownik</option>
          <option value="admin">Administrator</option>
        </select>
        {renderError('role')}
      </div>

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

      {/* z dala od "Zapisz"; własnego konta nie można zablokować ani usunąć */}
      {!isNew && !isSelf && (
        <>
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
          <div className={styles.block}>
            <p className={styles.note}>Usunięcie kasuje konto na stałe i zwalnia jego login.</p>
            <Button type="button" variant="neutral" disabled={busy} onClick={() => setConfirmDelete(true)}>
              Usuń konto…
            </Button>
          </div>
        </>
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

      {confirmDelete && (
        <ConfirmDialog
          title={`Usunąć konto: ${user.displayName}?`}
          confirmLabel="Usuń na stałe"
          danger
          busy={busy}
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        >
          <p>
            Konto (login: {user.login}) i jego uprawnienia znikną na stałe, a ta osoba od razu straci
            dostęp. Tej operacji nie można cofnąć.
          </p>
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
