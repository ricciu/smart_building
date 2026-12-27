import { getStored, setStored } from './store.js'

// Piętra do wyboru, od najniższego; w tej kolejności pokazuje je panel. Klient dostaje listę
// z GET /api/building, więc wystarczy zmienić ją tutaj.
export const FLOORS = [
  'Piwnica',
  'Parter',
  '1. piętro',
  '2. piętro',
  '3. piętro',
  '4. piętro',
  '5. piętro',
  'Poddasze',
]

// To, co administrator wpisał o pomieszczeniach: { [id]: { name, description, floor } }.
// Opis i piętro są opcjonalne ('' = brak).
let info = getStored('rooms') ?? {}

export const getRoomInfo = (id) => ({ name: `Pokój ${id}`, description: '', floor: '', ...info[id] })

export function setRoomInfo(id, value) {
  const next = { ...info, [id]: value }
  setStored('rooms', next)
  info = next
}
