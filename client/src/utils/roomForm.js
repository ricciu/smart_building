// Wartości wyjściowe formularza pokoju: to, co jest teraz w budynku (łącznie z poziomami suwaków).
export function getInitial(room) {
  const levels = room.levels ?? {}
  return {
    setpoint: Number(room.setpoint),
    lightOn: room.devices.light,
    brightness: levels.brightness ?? 0,
    blinds: levels.blinds ?? (room.devices.blinds ? 100 : 0),
    heatingOn: room.devices.heating,
    power: levels.power ?? 0,
    acOn: room.devices.ac,
    acSetpoint: room.acSetpoint,
    windowOpen: levels.window ?? (room.devices.window ? 100 : 0),
  }
}

// Które pola formularza należą do urządzenia (szybka naprawa kasuje ich niezapisane zmiany).
export const DEVICE_FIELDS = {
  heating: ['heatingOn', 'power'],
  ac: ['acOn', 'acSetpoint'],
  window: ['windowOpen'],
}

// Ze szkicu zostają tylko pola, które faktycznie różnią się od stanu w budynku.
export function getEdits(room, draft = {}) {
  const base = getInitial(room)
  return Object.fromEntries(Object.entries(draft).filter(([key, value]) => value !== base[key]))
}
