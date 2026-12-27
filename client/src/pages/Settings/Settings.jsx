import { useState } from 'react'
import Header from '../../components/Header/Header'
import Button from '../../components/Button/Button'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog'
import { useToast } from '../../components/Toast/useToast'
import { api } from '../../api/client'
import { useRooms } from '../../data/useRooms'
import styles from './Settings.module.css'

function Settings() {
  const { rooms, reload, buildingName, renameBuilding } = useRooms()
  const toast = useToast()
  // tylko to, co użytkownik wpisał; pola, których nie ruszył, pokazują nazwę z kontekstu
  const [names, setNames] = useState({})
  const [buildingDraft, setBuildingDraft] = useState(null) // null = bez zmian
  const [saving, setSaving] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [resetting, setResetting] = useState(false)

  const nameOf = (room) => names[room.id] ?? room.name
  const buildingValue = buildingDraft ?? buildingName
  const changedRooms = rooms.filter((room) => nameOf(room).trim() !== room.name)
  const buildingChanged = buildingDraft !== null && buildingDraft.trim() !== buildingName
  const hasChanges = changedRooms.length > 0 || buildingChanged
  // pusta nazwa budynku liczy się dopiero, gdy użytkownik sam ją skasował (przed załadowaniem jest "")
  const hasEmpty =
    (buildingDraft !== null && buildingDraft.trim() === '') ||
    rooms.some((room) => nameOf(room).trim() === '')

  async function handleSave() {
    setSaving(true)
    try {
      if (buildingChanged) await renameBuilding(buildingDraft.trim())
      await Promise.all(changedRooms.map((room) => api.renameRoom(room.id, nameOf(room).trim())))
      await reload() // nowe nazwy widać od razu także w panelu i na liście alertów
      setNames({})
      setBuildingDraft(null)
      toast.success('Zapisano nazwy')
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

  return (
    <div>
      <Header />
      <div className={styles.content}>
        <div>
          <h2 className={styles.title}>Ustawienia budynku</h2>
          <p className={styles.sub}>
            Nadaj budynkowi i pomieszczeniom własne nazwy, zobaczą je wszyscy użytkownicy.
          </p>
        </div>

        <section className={styles.card}>
          <h3 className={styles.cardTitle}>Nazwy</h3>

          <label className={`${styles.field} ${styles.fieldWide}`}>
            Nazwa budynku
            <input
              value={buildingValue}
              maxLength={40}
              onChange={(e) => setBuildingDraft(e.target.value)}
            />
          </label>

          <div className={styles.grid}>
            {rooms.map((room) => (
              <label key={room.id} className={styles.field}>
                {/* numer + piętro: etykieta jest unikalna także po zmianie nazwy pokoju */}
                Pomieszczenie {room.id} · {room.floor}
                <input
                  value={nameOf(room)}
                  maxLength={30}
                  onChange={(e) => setNames({ ...names, [room.id]: e.target.value })}
                />
              </label>
            ))}
          </div>

          <div className={styles.actions}>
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
            zostaną utracone. Nazwy pomieszczeń i konta użytkowników zostają bez zmian.
          </p>
          <div className={styles.actions}>
            <Button variant="neutral" onClick={() => setConfirmReset(true)}>
              Przywróć stan początkowy…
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
    </div>
  )
}

export default Settings
