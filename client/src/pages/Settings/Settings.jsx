import { useState } from 'react'
import Header from '../../components/Header/Header'
import Button from '../../components/Button/Button'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog'
import UnsavedGuard from '../../components/UnsavedGuard/UnsavedGuard'
import { useToast } from '../../components/Toast/useToast'
import { api } from '../../api/client'
import { useAuth } from '../../auth/useAuth'
import { useRooms } from '../../data/useRooms'
import { plural } from '../../utils/plural'
import { HINT_KEY } from '../../utils/rooms'
import styles from './Settings.module.css'

function Settings() {
  const { rooms, reload, buildingName, floorOptions, renameBuilding } = useRooms()
  const { endSession } = useAuth()
  const toast = useToast()
  // tylko to, co użytkownik zmienił: { [roomId]: { name?, description?, floor? } }; pola, których
  // nie ruszył, pokazują wartość z kontekstu
  const [edits, setEdits] = useState({})
  // zaznaczanie kilku pomieszczeń, żeby ustawić im piętro naraz
  const [checkedIds, setCheckedIds] = useState([])
  const [bulkFloor, setBulkFloor] = useState('')
  const [bulkInfo, setBulkInfo] = useState('')
  const [buildingDraft, setBuildingDraft] = useState(null) // null = bez zmian
  const [saving, setSaving] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [confirmFactory, setConfirmFactory] = useState(false)
  const [resetting, setResetting] = useState(false)

  // po numerze, a nie piętrami jak na panelu: pola nie zmieniają miejsca po zapisie
  const sortedRooms = [...rooms].sort((a, b) => a.id - b.id)
  const infoOf = ({ id, name, description, floor }) => ({ name, description, floor, ...edits[id] })
  const trimmed = (room) => {
    const { name, description, floor } = infoOf(room)
    return { name: name.trim(), description: description.trim(), floor }
  }
  const editRoom = (id, patch) =>
    setEdits((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }))
  const allChecked = rooms.length > 0 && checkedIds.length === rooms.length

  function toggleRoom(id, checked) {
    setCheckedIds((prev) => (checked ? [...prev, id] : prev.filter((other) => other !== id)))
    setBulkInfo('')
  }

  function toggleAll(checked) {
    setCheckedIds(checked ? rooms.map((room) => room.id) : [])
    setBulkInfo('')
  }

  // Zmienia tylko formularz, tak jak wybór piętra przy pojedynczym pokoju; zapisuje "Zapisz zmiany".
  function applyFloor() {
    checkedIds.forEach((id) => editRoom(id, { floor: bulkFloor }))
    const count = checkedIds.length
    setBulkInfo(
      `${bulkFloor || 'Bez piętra'}: ustawiono dla ${count} ${plural(count, 'pomieszczenia', 'pomieszczeń', 'pomieszczeń')}. Zapisz zmiany, żeby zostały.`
    )
    setCheckedIds([])
  }

  const buildingValue = buildingDraft ?? buildingName
  const changedRooms = rooms.filter((room) =>
    Object.entries(trimmed(room)).some(([key, value]) => value !== room[key])
  )
  const buildingChanged = buildingDraft !== null && buildingDraft.trim() !== buildingName
  const hasChanges = changedRooms.length > 0 || buildingChanged
  // pusta nazwa budynku liczy się dopiero, gdy użytkownik sam ją skasował (przed załadowaniem jest "")
  const hasEmpty =
    (buildingDraft !== null && buildingDraft.trim() === '') ||
    rooms.some((room) => trimmed(room).name === '')

  async function handleSave() {
    setSaving(true)
    try {
      if (buildingChanged) await renameBuilding(buildingDraft.trim())
      await Promise.all(changedRooms.map((room) => api.updateRoomInfo(room.id, trimmed(room))))
      await reload() // nowe nazwy widać od razu także w panelu i na liście alertów
      setEdits({})
      setBulkInfo('')
      setBuildingDraft(null)
      toast.success('Zapisano ustawienia')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleReset() {
    setResetting(true)
    try {
      await api.resetRooms()
      await reload()
      toast.success('Przywrócono stan początkowy budynku')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setResetting(false)
      setConfirmReset(false)
    }
  }

  // Konto, na którym pracujemy, też znika, więc po udanym resecie zostaje tylko ekran logowania.
  async function handleFactoryReset() {
    setResetting(true)
    try {
      await api.factoryReset()
      localStorage.removeItem(HINT_KEY)
      // bez tego niezapisane zmiany zatrzymałyby przejście do logowania
      setEdits({})
      setBuildingDraft(null)
      endSession('Przywrócono ustawienia fabryczne. Zaloguj się kontem startowym.')
    } catch (err) {
      toast.error(err.message)
      setResetting(false)
      setConfirmFactory(false)
    }
  }

  const floorChoices = (
    <>
      <option value="">Bez piętra</option>
      {floorOptions.map((floor) => (
        <option key={floor} value={floor}>
          {floor}
        </option>
      ))}
    </>
  )

  return (
    <div>
      <Header />
      <UnsavedGuard when={hasChanges} />
      <div className={styles.content}>
        <div>
          <h2 className={styles.title}>Ustawienia budynku</h2>
          <p className={styles.sub}>
            Nazwij i opisz pomieszczenia. Zmiany zobaczą wszyscy użytkownicy.
          </p>
        </div>

        <section className={styles.card}>
          <h3 className={styles.cardTitle}>Budynek i pomieszczenia</h3>

          <label className={`${styles.field} ${styles.fieldWide}`}>
            Nazwa budynku
            <input
              value={buildingValue}
              maxLength={40}
              onChange={(e) => setBuildingDraft(e.target.value)}
            />
          </label>

          <div className={styles.bulk} role="group" aria-label="Piętro dla kilku pomieszczeń">
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={allChecked}
                // stan pośredni: zaznaczone są tylko niektóre
                ref={(el) => {
                  if (el) el.indeterminate = checkedIds.length > 0 && !allChecked
                }}
                onChange={(e) => toggleAll(e.target.checked)}
              />
              Zaznacz wszystkie
            </label>
            <select
              className={styles.input}
              aria-label="Piętro dla zaznaczonych"
              value={bulkFloor}
              onChange={(e) => setBulkFloor(e.target.value)}
            >
              {floorChoices}
            </select>
            <Button variant="neutral" disabled={checkedIds.length === 0} onClick={applyFloor}>
              Ustaw zaznaczonym{checkedIds.length > 0 && ` (${checkedIds.length})`}
            </Button>
            <p className={styles.bulkInfo} role="status">
              {bulkInfo}
            </p>
          </div>

          <div className={styles.grid}>
            {sortedRooms.map((room) => {
              const info = infoOf(room)
              return (
                <div key={room.id} className={styles.room}>
                  {/* numer: etykieta jest unikalna także po zmianie nazwy pokoju */}
                  <label className={styles.check}>
                    <input
                      type="checkbox"
                      checked={checkedIds.includes(room.id)}
                      onChange={(e) => toggleRoom(room.id, e.target.checked)}
                    />
                    Pomieszczenie {room.id}
                  </label>
                  <input
                    className={styles.input}
                    aria-label={`Nazwa: Pomieszczenie ${room.id}`}
                    value={info.name}
                    maxLength={30}
                    onChange={(e) => editRoom(room.id, { name: e.target.value })}
                  />
                  <input
                    className={styles.input}
                    aria-label={`Opis: Pomieszczenie ${room.id}`}
                    placeholder="Opis (opcjonalnie)"
                    value={info.description}
                    maxLength={60}
                    onChange={(e) => editRoom(room.id, { description: e.target.value })}
                  />
                  <select
                    className={styles.input}
                    aria-label={`Piętro: Pomieszczenie ${room.id}`}
                    value={info.floor}
                    onChange={(e) => editRoom(room.id, { floor: e.target.value })}
                  >
                    {floorChoices}
                  </select>
                </div>
              )
            })}
          </div>

          <div className={`${styles.actions} ${styles.saveBar}`}>
            {hasEmpty && <p className={styles.problem}>Nazwy nie mogą być puste.</p>}
            <Button disabled={!hasChanges || hasEmpty || saving} onClick={handleSave}>
              {saving ? 'Zapisywanie…' : 'Zapisz zmiany'}
            </Button>
          </div>
        </section>

        <section className={`${styles.card} ${styles.danger}`}>
          <h3 className={styles.cardTitle}>Przywracanie stanu początkowego</h3>
          <p className={styles.cardText}>
            Przywraca urządzenia i odczyty w budynku do stanu początkowego. Wszystkie ręczne zmiany
            zostaną utracone. Nazwy i opisy pomieszczeń oraz konta użytkowników zostają bez zmian.
          </p>
          <div className={styles.actions}>
            <Button variant="neutral" onClick={() => setConfirmReset(true)}>
              Przywróć stan początkowy…
            </Button>
          </div>
        </section>

        <section className={`${styles.card} ${styles.danger}`}>
          <h3 className={styles.cardTitle}>Reset całego panelu</h3>
          <p className={styles.cardText}>
            Przywraca panel do stanu z pierwszego uruchomienia: usuwa wszystkie konta, nazwę budynku
            oraz nazwy, opisy i piętra pomieszczeń, a urządzenia ustawia od nowa. Zostają tylko konta
            startowe ustawione na serwerze, z ich pierwotnymi hasłami.
          </p>
          <div className={styles.actions}>
            <Button variant="neutral" onClick={() => setConfirmFactory(true)}>
              Zresetuj cały panel…
            </Button>
          </div>
        </section>
      </div>

      {confirmReset && (
        <ConfirmDialog
          title="Przywrócić stan początkowy budynku?"
          confirmLabel="Przywróć"
          danger
          busy={resetting}
          onConfirm={handleReset}
          onCancel={() => setConfirmReset(false)}
        >
          <p>
            Urządzenia i odczyty we wszystkich pomieszczeniach wrócą do stanu początkowego. Tej
            operacji nie można cofnąć.
          </p>
        </ConfirmDialog>
      )}

      {confirmFactory && (
        <ConfirmDialog
          title="Zresetować cały panel?"
          confirmLabel="Usuń wszystko"
          danger
          busy={resetting}
          onConfirm={handleFactoryReset}
          onCancel={() => setConfirmFactory(false)}
        >
          <p>
            Znikną wszystkie dodane konta (także Twoje), zmienione hasła oraz nazwy, opisy i piętra, a
            wszyscy zostaną wylogowani. Zalogujesz się potem tylko kontem startowym i jego pierwotnym
            hasłem. Tej operacji nie można cofnąć.
          </p>
        </ConfirmDialog>
      )}
    </div>
  )
}

export default Settings
