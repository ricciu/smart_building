import { formatTemp } from './climate'

// Progi takie jak w API budynku (tablica `alerts` z ?action=building).
export const TEMP_HIGH = 27
export const TEMP_LOW = 17
export const WINDOW_OPEN = 20 // % otwarcia; mniejsze uchylenie nie jest alertem

const isWindowOpen = (room) => room.levels.window > WINDOW_OPEN

export function getStatus(room) {
  const { heating, ac } = room.devices
  const temp = Number(room.temperature)

  if (heating && ac) return 'alarm'
  if (isWindowOpen(room) && (heating || ac)) return 'warning'
  if (temp > TEMP_HIGH || temp < TEMP_LOW) return 'warning'
  return 'ok'
}
// Powody alertu, zgodne z regułami getStatus.
// `code` to stały identyfikator powodu (treść `text` zawiera temperaturę, która się zmienia),
// po nim wykrywamy, że powód pojawił się na nowo i grupujemy pokoje z tym samym problemem.
// `label` to ogólna nazwa problemu (bez liczb), `short` jej wersja na kafelek pokoju,
// `detail` wartość specyficzna dla pokoju.
export function getAlertReasons(room) {
  const { heating, ac } = room.devices
  const temp = Number(room.temperature)
  const reasons = []

  if (heating && ac) {
    const text = 'Ogrzewanie i klimatyzacja działają jednocześnie'
    reasons.push({ code: 'heating-ac', level: 'alarm', label: text, short: 'Grzeje i chłodzi naraz', text })
  }
  if (isWindowOpen(room) && (heating || ac)) {
    const label = `Okno otwarte przy ${heating ? 'włączonym ogrzewaniu' : 'włączonej klimatyzacji'}`
    const short = `Okno otwarte, ${heating ? 'grzeje' : 'chłodzi'}`
    reasons.push({ code: heating ? 'window-heating' : 'window-ac', level: 'warning', label, short, text: label })
  }
  if (temp > TEMP_HIGH) {
    const detail = formatTemp(temp)
    reasons.push({ code: 'temp-high', level: 'warning', label: 'Wysoka temperatura', short: 'Za ciepło', detail, text: `Wysoka temperatura (${detail})` })
  }
  if (temp < TEMP_LOW) {
    const detail = formatTemp(temp)
    reasons.push({ code: 'temp-low', level: 'warning', label: 'Niska temperatura', short: 'Za zimno', detail, text: `Niska temperatura (${detail})` })
  }

  return reasons
}

// Pokoje z aktywnymi alertami razem z powodami, alarmy przed ostrzeżeniami.
// Sortowanie jest stabilne, więc w obrębie grupy zostaje kolejność pokoi.
// Wspólne dla dzwonka (liczba, kolor) i panelu (lista).
export function getActiveAlerts(rooms) {
  return rooms
    .map((room) => ({ room, reasons: getAlertReasons(room) }))
    .filter((item) => item.reasons.length > 0)
    .sort((a, b) => (b.room.status === 'alarm') - (a.room.status === 'alarm'))
}

// Łączy pokoje z identycznym zestawem powodów w jedną pozycję ("9 pomieszczeń: niska
// temperatura"), żeby lista alertów nie powtarzała tej samej informacji dziesięć razy.
// Kolejność grup = kolejność pierwszego pokoju w liście (alarmy są na początku).
export function groupAlerts(alerts) {
  const groups = new Map()
  for (const item of alerts) {
    const key = item.reasons.map((reason) => reason.code).join('+')
    if (!groups.has(key)) {
      groups.set(key, { key, status: item.room.status, reasons: item.reasons, items: [] })
    }
    groups.get(key).items.push(item)
  }
  return [...groups.values()]
}

// Wyłączenie ogrzewania albo klimatyzacji jako naprawa. `undo` przywraca też moc grzejnika.
function switchOff(room, device) {
  const heating = device === 'heating'
  return {
    device,
    label: heating ? 'Wyłącz ogrzewanie' : 'Wyłącz klimatyzację',
    done: heating ? 'wyłączono ogrzewanie' : 'wyłączono klimatyzację',
    changes: { devices: { [device]: false } },
    undo: {
      devices: { [device]: true },
      ...(heating ? { levels: { power: room.levels.power } } : {}),
    },
  }
}

// Naprawy, które usuwają przyczynę alertu, od najważniejszej:
//  - ogrzewanie i klimatyzacja naraz: wyłączamy to, które w danej chwili szkodzi
//    (w chłodnym pokoju klimatyzację, w ciepłym ogrzewanie),
//  - otwarte okno przy ogrzewaniu/klimatyzacji: zamykamy okno albo wyłączamy urządzenie.
// Za wysokiej lub za niskiej temperatury nie da się naprawić jednym kliknięciem.
function getAllRemedies(room) {
  const { heating, ac } = room.devices
  const remedies = []

  if (heating && ac) {
    remedies.push(switchOff(room, Number(room.temperature) < Number(room.setpoint) ? 'ac' : 'heating'))
  }
  if (isWindowOpen(room) && (heating || ac)) {
    remedies.push({
      device: 'window',
      label: 'Zamknij okno',
      done: 'zamknięto okno',
      changes: { levels: { window: 0 } },
      undo: { levels: { window: room.levels.window } },
    })
    if (!(heating && ac)) remedies.push(switchOff(room, heating ? 'heating' : 'ac'))
  }
  return remedies
}

// `remedies`: naprawy dostępne dla tego użytkownika; `blocked`: naprawa istnieje, ale
// użytkownik nie może sterować żadnym z potrzebnych urządzeń.
export function getRemedies(room) {
  const all = getAllRemedies(room)
  const remedies = all.filter((remedy) => (room.canControl ?? []).includes(remedy.device))
  return { remedies, blocked: all.length > 0 && remedies.length === 0 }
}

// Pokoje na panelu: piętrami, w kolejności, w jakiej przyszły z API. Alert nie zmienia miejsca
// pokoju, żeby każdy był zawsze tam, gdzie użytkownik go pamięta. Piętro jest opcjonalne: dopóki
// żaden pokój go nie ma, jest jedna grupa "Pomieszczenia".
export function groupRooms(rooms) {
  const groups = []
  const floors = new Map()
  for (const room of rooms) {
    if (!floors.has(room.floor)) floors.set(room.floor, [])
    floors.get(room.floor).push(room)
  }
  for (const [floor, list] of floors) {
    const title = floor || (rooms.some((room) => room.floor) ? 'Bez piętra' : 'Pomieszczenia')
    groups.push({ key: `floor:${floor}`, title, rooms: list })
  }
  return groups
}
