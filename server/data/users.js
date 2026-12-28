import bcrypt from 'bcryptjs'
import { getStored, setStored } from './store.js'

const hash = (password) => bcrypt.hashSync(password, 10)

// rooms: 'all' = wszystkie pomieszczenia
// w przeciwnym razie lista: roomId + urządzenia, którymi wolno sterować (pusta = tylko podgląd)
// Konta startowe działają tylko, dopóki nie ma zapisanych kont. Po pierwszej zmianie w zakładce
// Użytkownicy ani ta lista, ani ADMIN_PASSWORD nic już nie zmieniają.
//  - ADMIN_PASSWORD: hasło konta "admin" (wdrożenie),
//  - DEMO_ACCOUNTS=true: konta demo z hasłami jawnymi w tym pliku, tylko do pracy lokalnej.
//    Repozytorium jest publiczne, więc bez wyraźnej zgody nie ma ich wcale.
const adminPassword = process.env.ADMIN_PASSWORD ?? ''
const hasAdminPassword = adminPassword.length >= 8
const demoAccounts = process.env.DEMO_ACCOUNTS === 'true'

const getDemoUsers = () => [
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

let defaults = null // liczone raz, bo skróty haseł są celowo wolne
function getDefaultUsers() {
  if (defaults) return defaults
  defaults = demoAccounts ? getDemoUsers() : []
  if (hasAdminPassword) {
    const admin = {
      id: 1,
      login: 'admin',
      passwordHash: hash(adminPassword),
      displayName: 'Administrator',
      role: 'admin',
      rooms: 'all',
    }
    defaults = [admin, ...defaults.filter((user) => user.id !== admin.id)]
  }
  return defaults
}

export const getUsers = () => getStored('users') ?? getDefaultUsers()
export const saveUsers = (next) => setStored('users', next)
// czy bez zapisanych kont ktokolwiek mógłby się zalogować
export const hasDefaultAccounts = () => hasAdminPassword || demoAccounts
export const hasAccounts = () => Boolean(getStored('users')) || hasDefaultAccounts()

// Po przywróceniu ustawień fabrycznych wracają konta startowe ze starymi id, więc tokeny wydane
// wcześniej (sekundy, jak `iat` w JWT) przestają się liczyć.
export const getSessionsFrom = () => getStored('sessionsFrom') ?? 0
