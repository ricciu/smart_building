import { useEffect, useState } from 'react'
import Header from '../../components/Header/Header'
import Button from '../../components/Button/Button'
import UserForm from '../../components/UserForm/UserForm'
import { useToast } from '../../components/Toast/useToast'
import { DEVICE_LABELS } from '../../components/UserForm/deviceLabels'
import { api } from '../../api/client'
import { useAuth } from '../../auth/useAuth'
import { useRooms } from '../../data/useRooms'
import styles from './Household.module.css'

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
  const [users, setUsers] = useState([])
  const [editing, setEditing] = useState(null) // null = zamknięty, { user } = edycja, { user: null } = nowe konto
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .getUsers()
      .then(setUsers)
      .catch((err) => {
        setError(err.message)
        toast.error(`Nie udało się pobrać danych: ${err.message}`)
      })
  }, [toast])

  const roomNames = Object.fromEntries(rooms.map((room) => [room.id, room.name]))

  async function handleSave(payload) {
    if (editing.user) {
      const updated = await api.updateUser(editing.user.id, payload)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      setEditing({ user: updated })
    } else {
      const created = await api.createUser(payload)
      setUsers((prev) => [...prev, created])
      setEditing({ user: created })
    }
  }

  return (
    <div>
      <Header />
      <div className={styles.content}>
        <main className={styles.main}>
          <div className={styles.head}>
            <div>
              <h2 className={styles.title}>Domownicy i uprawnienia</h2>
              <p className={styles.sub}>
                Zarządzaj kontami, rolami i tym, czym każda osoba może sterować.
              </p>
            </div>
            <Button onClick={() => setEditing({ user: null })}>Dodaj domownika</Button>
          </div>

          {error && <p className={styles.sub}>Nie udało się pobrać danych: {error}</p>}

          <ul className={styles.list}>
            {users.map((user) => (
              <li key={user.id} className={styles.item} data-blocked={user.blocked}>
                <div className={styles.itemTop}>
                  <p className={styles.name}>{user.displayName}</p>
                  <span className={styles.role} data-role={user.role}>
                    {user.role === 'admin' ? 'Administrator' : 'Użytkownik'}
                  </span>
                  {user.blocked && <span className={styles.blocked}>Zablokowane</span>}
                </div>
                <p className={styles.access}>{describeAccess(user, roomNames)}</p>
                <div>
                  <Button variant="neutral" onClick={() => setEditing({ user })}>
                    Edytuj
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </main>

        {editing && (
          <aside>
            <UserForm
              key={editing.user?.id ?? 'new'}
              user={editing.user}
              rooms={rooms}
              isSelf={editing.user?.id === me.id}
              onSave={handleSave}
              onCancel={() => setEditing(null)}
            />
          </aside>
        )}
      </div>
    </div>
  )
}

export default Household