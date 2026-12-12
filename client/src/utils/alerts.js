export function getStatus(room) {
  const { heating, ac, window } = room.devices
  const temp = Number(room.temperature)

  if (heating && ac) return 'alarm'
  if (window && (heating || ac)) return 'warning'
  if (temp > 26 || temp < 17) return 'warning'
  return 'ok'
}
// Powody alertu, zgodne z regułami getStatus.
// `code` to stały identyfikator powodu (treść `text` zawiera temperaturę, która się zmienia),
// po nim wykrywamy, że powód pojawił się na nowo i grupujemy pokoje z tym samym problemem.
// `label` to ogólna nazwa problemu (bez liczb), `detail` wartość specyficzna dla pokoju.
export function getAlertReasons(room) {
  const { heating, ac, window } = room.devices
  const temp = Number(room.temperature)
  const reasons = []

  if (heating && ac) {
    const text = 'Ogrzewanie i klimatyzacja działają jednocześnie'
    reasons.push({ code: 'heating-ac', level: 'alarm', label: text, text })
  }
  if (window && (heating || ac)) {
    const label = `Okno otwarte przy włączonym ${heating ? 'ogrzewaniu' : 'klimatyzacji'}`
    reasons.push({ code: heating ? 'window-heating' : 'window-ac', level: 'warning', label, text: label })
  }
  if (temp > 26) {
    const detail = `${temp.toFixed(1)}°C`
    reasons.push({ code: 'temp-high', level: 'warning', label: 'Wysoka temperatura', detail, text: `Wysoka temperatura (${detail})` })
  }
  if (temp < 17) {
    const detail = `${temp.toFixed(1)}°C`
    reasons.push({ code: 'temp-low', level: 'warning', label: 'Niska temperatura', detail, text: `Niska temperatura (${detail})` })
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

// Szybka naprawa konfliktu ogrzewania z klimatyzacją: wyłączamy to urządzenie, które w danej
// chwili szkodzi (w chłodnym pokoju klimatyzację, w ciepłym ogrzewanie). Zwraca null, gdy
// pokój nie ma konfliktu albo użytkownik nie może sterować tym urządzeniem.
export function getConflictFix(room) {
  const { heating, ac } = room.devices
  if (!(heating && ac)) return null

  const device = Number(room.temperature) < Number(room.setpoint) ? 'ac' : 'heating'
  if (!(room.canControl ?? []).includes(device)) return null

  return device === 'ac'
    ? { device, label: 'Wyłącz klimatyzację', done: 'wyłączono klimatyzację' }
    : { device, label: 'Wyłącz ogrzewanie', done: 'wyłączono ogrzewanie' }
}
