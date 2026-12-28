import { useEffect, useRef, useState } from 'react'
import Header from '../../components/Header/Header'
import Button from '../../components/Button/Button'
import BottomSheet from '../../components/BottomSheet/BottomSheet'
import DiscardDialog from '../../components/UnsavedGuard/DiscardDialog'
import UnsavedGuard from '../../components/UnsavedGuard/UnsavedGuard'
import UserForm from '../../components/UserForm/UserForm'
import { useToast } from '../../components/Toast/useToast'
import { DEVICE_LABELS } from '../../components/UserForm/deviceLabels'
import { api } from '../../api/client'
import { useAuth } from '../../auth/useAuth'
import { useRooms } from '../../data/useRooms'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import styles from './Household.module.css'

// Od tej szerokości formularz konta jest panelem obok listy; poniżej otwiera się w arkuszu.
// Musi zgadzać się z media query w Household.module.css.
const WIDE_QUERY = '(min-width: 1100px)'

const ROLE_LABEL = { admin: 'Administrator', user: 'Użytkownik' }

function describeAccess(user, roomNames) {
  if (user.rooms === 'all') return 'Wszystkie pomieszczenia, pełne sterowanie'
  if (user.rooms.length === 0) return 'Brak przypisanych pomieszczeń'
  return user.rooms
    .map((r) => {
      const name = roomNames[r.roomId] ?? `Pokój ${r.roomId}`
      return r.devices.length
        ? `${name} (steruje: ${r.devices.map((d) => DEVICE_LABELS[d].toLowerCase()).join(', ')})`
        : `${name} (podgląd)`
    })
    .join(' · ')
}

function Household() {
  const { user: me } = useAuth()
  const { rooms } = useRooms()
  const toast = useToast()
  const wide = useMediaQuery(WIDE_QUERY)
  const [users, setUsers] = useState([])
  const [editing, setEditing] = useState(null) // null = zamknięty, { user } = edycja, { user: null } = nowe konto
  const [error, setError] = useState('')
  const [formDirty, setFormDirty] = useState(false)
  const [pending, setPending] = useState(null) // { next } = przejście czekające na "Odrzucić zmiany?"
  const [deletions, setDeletions] = useState(0)
  const addButtonRef = useRef(null)

  useEffect(() => {
    api
      .getUsers()
      .then(setUsers)
      .catch((err) => {
        setError(err.message)
        toast.error(`Nie udało się pobrać danych: ${err.message}`)
      })
  }, [toast])

  // Przycisk "Edytuj" usuniętego konta już nie istnieje, więc focus przechodzi na "Dodaj użytkownika".
  // Efekt działa dopiero po sprzątaniu zamkniętych okien, które też próbują oddać focus.
  useEffect(() => {
    if (deletions > 0) addButtonRef.current?.focus()
  }, [deletions])

  const roomNames = Object.fromEntries(rooms.map((room) => [room.id, room.name]))

  // każda zmiana otwartego formularza przechodzi tędy, żeby nie zgubić niezapisanych zmian
  function openForm(next) {
    if (editing && next && editing.user?.id === next.user?.id) return
    if (formDirty) setPending({ next })
    else setEditing(next)
  }

  // Na szerokim ekranie formularz zostaje otwarty po zapisie (można od razu zmienić coś jeszcze),
  // w arkuszu na telefonie zamykamy go, tak jak formularz pokoju na panelu.
  async function handleSave(payload) {
    const saved = editing.user
      ? await api.updateUser(editing.user.id, payload)
      : await api.createUser(payload)
    setUsers((prev) =>
      editing.user ? prev.map((u) => (u.id === saved.id ? saved : u)) : [...prev, saved]
    )
    // blokada konta zapisuje się osobno, więc nie zamyka arkusza z innymi zmianami
    setEditing(wide || 'blocked' in payload ? { user: saved } : null)
  }

  async function handleDelete() {
    const { id } = editing.user
    try {
      await api.deleteUser(id)
    } catch (err) {
      if (err.status !== 404) throw err // 404: ktoś usunął je wcześniej, skutek jest ten sam
    }
    setUsers((prev) => prev.filter((u) => u.id !== id))
    setEditing(null)
    setDeletions((n) => n + 1)
  }

  const form = editing && (
    <UserForm
      key={editing.user?.id ?? 'new'}
      user={editing.user}
      rooms={rooms}
      isSelf={editing.user?.id === me.id}
      embedded={!wide}
      onSave={handleSave}
      onDelete={handleDelete}
      onCancel={() => openForm(null)}
      onDirtyChange={setFormDirty}
    />
  )

  return (
    <div>
      <Header />
      <UnsavedGuard when={formDirty} />
      {pending && (
        <DiscardDialog
          onDiscard={() => {
            setEditing(pending.next)
            setPending(null)
          }}
          onStay={() => setPending(null)}
        />
      )}
      <div className={styles.content}>
        <main className={styles.main}>
          <div className={styles.head}>
            <div>
              <h2 className={styles.title}>Użytkownicy i uprawnienia</h2>
              <p className={styles.sub}>
                Zarządzaj kontami, rolami i tym, czym każda osoba może sterować.
              </p>
            </div>
            <Button ref={addButtonRef} data-add-user="" onClick={() => openForm({ user: null })}>
              Dodaj użytkownika
            </Button>
          </div>

          {error && <p className={styles.sub}>Nie udało się pobrać danych: {error}</p>}

          <ul className={styles.list}>
            {users.map((user) => {
              const roleLabel = ROLE_LABEL[user.role] ?? ROLE_LABEL.user
              // konto o nazwie "Administrator" nie potrzebuje drugiej plakietki "Administrator"
              const showRole = user.displayName.trim().toLowerCase() !== roleLabel.toLowerCase()
              return (
                <li key={user.id} className={styles.item} data-blocked={user.blocked}>
                  <div className={styles.itemTop}>
                    <p className={styles.name}>{user.displayName}</p>
                    {showRole && (
                      <span className={styles.role} data-role={user.role}>
                        {roleLabel}
                      </span>
                    )}
                    {user.blocked && <span className={styles.blocked}>Zablokowane</span>}
                  </div>
                  <p className={styles.access}>
                    Login: <span className={styles.login}>{user.login}</span>
                  </p>
                  <p className={styles.access}>{describeAccess(user, roomNames)}</p>
                  <div>
                    <Button
                      variant="neutral"
                      data-user-id={user.id}
                      aria-label={`Edytuj konto: ${user.displayName}`}
                      onClick={() => openForm({ user })}
                    >
                      Edytuj
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        </main>

        {wide && (
          <aside className={styles.aside}>
            {form ?? (
              <div className={styles.placeholder}>
                <p className={styles.placeholderTitle}>Wybierz użytkownika</p>
                <p className={styles.sub}>
                  Kliknij „Edytuj” przy koncie, aby zmienić jego rolę i uprawnienia, albo dodaj nowego
                  użytkownika.
                </p>
              </div>
            )}
          </aside>
        )}
      </div>

      {!wide && editing && (
        <BottomSheet
          title={editing.user ? `Konto: ${editing.user.displayName}` : 'Nowy użytkownik'}
          onClose={() => openForm(null)}
          // po zamknięciu focus wraca na przycisk, który otworzył arkusz
          returnFocus={() =>
            document.querySelector(
              editing.user ? `[data-user-id="${editing.user.id}"]` : '[data-add-user]'
            )
          }
        >
          {form}
        </BottomSheet>
      )}
    </div>
  )
}

export default Household
