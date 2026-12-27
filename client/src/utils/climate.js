// Zakres wilgotności uznawany za normalny; poza nim kafelek pokoju pokazuje plakietkę.
export const HUMIDITY_RANGE = { min: 30, max: 60 }

// Różnica od temperatury zadanej, poniżej której uznajemy cel za osiągnięty.
const GOAL_TOLERANCE = 0.5

export function isHumidityOutOfRange(humidity) {
  const value = Number(humidity)
  return value < HUMIDITY_RANGE.min || value > HUMIDITY_RANGE.max // dla NaN oba porównania są fałszem
}

// Temperatura do pokazania, po polsku z przecinkiem: "21.4" -> "21,4°C". Zawsze jedno miejsce
// po przecinku, żeby liczby na kafelkach miały równą szerokość.
export function formatTemp(value) {
  return `${Number(value).toFixed(1).replace('.', ',')}°C`
}

// 22 -> "22", 22.5 -> "22,5"
function formatDegrees(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', ',')
}

// Jedna linia o tym, co się dzieje z temperaturą w pokoju. Reguły sprawdzamy po kolei,
// pierwsza pasująca wygrywa:
//   1. ogrzewanie i klimatyzacja naraz        -> konflikt (alarm)
//   2. ogrzewanie włączone, jest chłodniej    -> "Grzeje do X°"
//   3. klimatyzacja włączona, jest cieplej    -> "Chłodzi do X°" (X to jej własny cel, nie grzejnika)
//   4. różnica od zadanej poniżej 0,5 stopnia -> "Cel osiągnięty (X°)"
//   5. w pozostałych przypadkach (nic nie koryguje różnicy, także ogrzewanie przy
//      przegrzaniu) -> "X,X° poniżej / powyżej celu"
// `icon` to nazwa znaku w ClimateIcon: strzałki (up, down) oznaczają aktywną zmianę, trójkąty
// (above, below) tylko położenie względem celu bez żadnej korekty. `tone` służy do kolorowania w CSS.
// Zwraca null, gdy dane są niepoprawne (nie ma sensu pokazywać "NaN°").
export function getClimateLine({ temperature, setpoint, acSetpoint, devices }) {
  const { heating, ac } = devices
  const temp = Number(temperature)
  // grzejnik i klimatyzacja mają w API osobne cele; bez włączonej klimatyzacji liczy się cel grzejnika
  const target = Number(ac && !heating ? acSetpoint : setpoint)
  if (Number.isNaN(temp) || Number.isNaN(target)) return null

  const goal = formatDegrees(target)

  if (heating && ac) return { tone: 'conflict', icon: null, text: 'Konflikt urządzeń' }
  if (heating && temp < target) return { tone: 'heating', icon: 'up', text: `Grzeje do ${goal}°` }
  if (ac && temp > target) return { tone: 'cooling', icon: 'down', text: `Chłodzi do ${goal}°` }

  // zaokrąglenie do 0,1 usuwa szum zmiennoprzecinkowy (21.6 - 22 = -0.3999…)
  const diff = Math.round((temp - target) * 10) / 10
  if (Math.abs(diff) < GOAL_TOLERANCE) return { tone: 'reached', icon: 'check', text: `Cel osiągnięty (${goal}°)` }

  const gap = Math.abs(diff).toFixed(1).replace('.', ',')
  return diff < 0
    ? { tone: 'below', icon: 'below', text: `${gap}° poniżej celu` }
    : { tone: 'above', icon: 'above', text: `${gap}° powyżej celu` }
}
