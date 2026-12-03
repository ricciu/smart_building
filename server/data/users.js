import bcrypt from 'bcryptjs'

const hash = (password) => bcrypt.hashSync(password, 10)

// rooms: 'all' = wszystkie pomieszczenia
// w przeciwnym razie lista: roomId + urządzenia, którymi wolno sterować (pusta = tylko podgląd)
export const users = [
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