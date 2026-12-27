import bcrypt from 'bcryptjs'
import { getStored, setStored } from './store.js'

const hash = (password) => bcrypt.hashSync(password, 10)

// rooms: 'all' = wszystkie pomieszczenia
// w przeciwnym razie lista: roomId + urządzenia, którymi wolno sterować (pusta = tylko podgląd)
// Konta startowe: działają tylko, dopóki nie ma zapisanych kont (storage/state.json). Po pierwszej
// zmianie w zakładce Użytkownicy edycja tej listy nic już nie zmienia.
const getDefaultUsers = () => [
  {
    id: 1,
    login: 'admin',
    passwordHash: hash('admin123'),
    displayName: 'Administrator',
    role: 'admin',
    rooms: 'all',
  },
  {
    id: 2,
    login: 'dziecko',
    passwordHash: hash('dziecko123'),
    displayName: 'Dziecko',
    role: 'user',
    rooms: [
      { roomId: 5, devices: ['light', 'blinds'] },
      { roomId: 1, devices: [] },
    ],
  },
  {
    id: 3,
    login: 'gosc',
    passwordHash: hash('gosc123'),
    displayName: 'Gość',
    role: 'user',
    rooms: [{ roomId: 8, devices: ['heating', 'light'] }],
  },
]

export const users = getStored('users') ?? getDefaultUsers()

// Podmienia zawartość tej samej tablicy, bo auth.js i trasy trzymają do niej odwołanie.
export function saveUsers(next) {
  setStored('users', next)
  users.splice(0, users.length, ...next)
}
