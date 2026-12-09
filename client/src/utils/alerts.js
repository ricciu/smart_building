export function getStatus(room) {
  const { heating, ac, window } = room.devices
  const temp = Number(room.temperature)

  if (heating && ac) return 'alarm'
  if (window && (heating || ac)) return 'warning'
  if (temp > 26 || temp < 17) return 'warning'
  return 'ok'
}
// Powody alertu, zgodne z regułami getStatus
export function getAlertReasons(room) {
  const { heating, ac, window } = room.devices
  const temp = Number(room.temperature)
  const reasons = []

  if (heating && ac) {
    reasons.push({ level: 'alarm', text: 'Ogrzewanie i klimatyzacja działają jednocześnie' })
  }
  if (window && (heating || ac)) {
    reasons.push({
      level: 'warning',
      text: `Okno otwarte przy włączonym ${heating ? 'ogrzewaniu' : 'klimatyzacji'}`,
    })
  }
  if (temp > 26) reasons.push({ level: 'warning', text: `Wysoka temperatura (${temp.toFixed(1)}°C)` })
  if (temp < 17) reasons.push({ level: 'warning', text: `Niska temperatura (${temp.toFixed(1)}°C)` })

  return reasons
}