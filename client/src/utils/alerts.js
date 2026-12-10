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
// po nim wykrywamy, że powód pojawił się na nowo.
export function getAlertReasons(room) {
  const { heating, ac, window } = room.devices
  const temp = Number(room.temperature)
  const reasons = []

  if (heating && ac) {
    reasons.push({
      code: 'heating-ac',
      level: 'alarm',
      text: 'Ogrzewanie i klimatyzacja działają jednocześnie',
    })
  }
  if (window && (heating || ac)) {
    reasons.push({
      code: heating ? 'window-heating' : 'window-ac',
      level: 'warning',
      text: `Okno otwarte przy włączonym ${heating ? 'ogrzewaniu' : 'klimatyzacji'}`,
    })
  }
  if (temp > 26) reasons.push({ code: 'temp-high', level: 'warning', text: `Wysoka temperatura (${temp.toFixed(1)}°C)` })
  if (temp < 17) reasons.push({ code: 'temp-low', level: 'warning', text: `Niska temperatura (${temp.toFixed(1)}°C)` })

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