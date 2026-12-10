// Zakres wilgotności uznawany za normalny; poza nim kafelek pokoju pokazuje plakietkę.
export const HUMIDITY_RANGE = { min: 30, max: 60 }

// Różnica od temperatury zadanej, poniżej której uznajemy cel za osiągnięty.
const GOAL_TOLERANCE = 0.5

export function isHumidityOutOfRange(humidity) {
  const value = Number(humidity)
  return value < HUMIDITY_RANGE.min || value > HUMIDITY_RANGE.max // dla NaN oba porównania są fałszem
}

// 22 -> "22", 22.5 -> "22,5"
function formatDegrees(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', ',')
}

// Jedna linia o tym, co się dzieje z temperaturą w pokoju. Reguły sprawdzamy po kolei,
// pierwsza pasująca wygrywa:
//   1. ogrzewanie i klimatyzacja naraz        -> konflikt (alarm)
//   2. ogrzewanie włączone, jest chłodniej    -> "Grzeje do X°"
//   3. klimatyzacja włączona, jest cieplej    -> "Chłodzi do X°"
//   4. różnica od zadanej poniżej 0,5 stopnia -> "Cel osiągnięty (X°)"
//   5. w pozostałych przypadkach (nic nie koryguje różnicy, także ogrzewanie przy
//      przegrzaniu) -> "X,X° poniżej / powyżej celu"
// `arrow` to znak kierunku: strzałki (↑ ↓) oznaczają aktywną zmianę, trójkąty (▼ ▲) tylko
// położenie względem celu bez żadnej korekty. `tone` służy do kolorowania w CSS.
// Zwraca null, gdy dane są niepoprawne (nie ma sensu pokazywać "NaN°").
export function getClimateLine({ temperature, setpoint, devices }) {
  const temp = Number(temperature)
  const target = Number(setpoint)
  if (Number.isNaN(temp) || Number.isNaN(target)) return null

  const { heating, ac } = devices
  const goal = formatDegrees(target)

  if (heating && ac) return { tone: 'conflict', arrow: '↕', text: 'Konflikt urządzeń' }
  if (heating && temp < target) return { tone: 'heating', arrow: '↑', text: `Grzeje do ${goal}°` }
  if (ac && temp > target) return { tone: 'cooling', arrow: '↓', text: `Chłodzi do ${goal}°` }

  // zaokrąglenie do 0,1 usuwa szum zmiennoprzecinkowy (21.6 - 22 = -0.3999…)
  const diff = Math.round((temp - target) * 10) / 10
  if (Math.abs(diff) < GOAL_TOLERANCE) return { tone: 'reached', arrow: '✓', text: `Cel osiągnięty (${goal}°)` }

  const gap = Math.abs(diff).toFixed(1).replace('.', ',')
  return diff < 0
    ? { tone: 'below', arrow: '▼', text: `${gap}° poniżej celu` }
    : { tone: 'above', arrow: '▲', text: `${gap}° powyżej celu` }
}
