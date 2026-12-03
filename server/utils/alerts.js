export function getStatus(room) {
  const { heating, ac, window } = room.devices
  const temp = Number(room.temperature)

  if (heating && ac) return 'alarm'
  if (window && (heating || ac)) return 'warning'
  if (temp > 26 || temp < 17) return 'warning'
  return 'ok'
}