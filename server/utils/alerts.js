// Progi takie jak w API budynku (tablica `alerts` z ?action=building).
const TEMP_HIGH = 27
const TEMP_LOW = 17
const WINDOW_OPEN = 20 // % otwarcia; mniejsze uchylenie nie jest alertem

const isWindowOpen = (room) => room.levels.window > WINDOW_OPEN

export function getStatus(room) {
  const { heating, ac } = room.devices
  const temp = Number(room.temperature)

  if (heating && ac) return 'alarm'
  if (isWindowOpen(room) && (heating || ac)) return 'warning'
  if (temp > TEMP_HIGH || temp < TEMP_LOW) return 'warning'
  return 'ok'
}