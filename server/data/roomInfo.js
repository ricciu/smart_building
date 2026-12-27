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

// To, co administrator wpisał o pomieszczeniu: { name, description, floor }. Opis i piętro są
// opcjonalne ('' = brak). Każdy pokój ma osobny wpis "room:N"; wspólny "rooms" to starszy zapis.
export const getRoomInfo = (id) => ({
  name: `Pokój ${id}`,
  description: '',
  floor: '',
  ...(getStored(`room:${id}`) ?? getStored('rooms')?.[id]),
})

export const setRoomInfo = (id, value) => setStored(`room:${id}`, value)
