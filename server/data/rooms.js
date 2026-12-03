const d = (light, blinds, heating, ac, window) => ({ light, blinds, heating, ac, window })

export const rooms = [
  { id: 1, name: 'Pokój 1', floor: 'Parter', temperature: '21.4', setpoint: '22', humidity: '45', status: 'ok', devices: d(true, true, true, false, false) },
  { id: 2, name: 'Pokój 2', floor: 'Parter', temperature: '22.0', setpoint: '22', humidity: '43', status: 'ok', devices: d(false, true, false, false, false) },
  { id: 3, name: 'Pokój 3', floor: 'Parter', temperature: '19.8', setpoint: '23', humidity: '58', status: 'warning', devices: d(true, true, true, false, true) },
  { id: 4, name: 'Pokój 4', floor: 'Parter', temperature: '23.1', setpoint: '22', humidity: '41', status: 'ok', devices: d(false, false, false, false, false) },
  { id: 5, name: 'Pokój 5', floor: 'Parter', temperature: '22.4', setpoint: '23', humidity: '45', status: 'ok', devices: d(true, true, true, false, false) },
  { id: 6, name: 'Pokój 6', floor: '1. piętro', temperature: '20.6', setpoint: '21', humidity: '47', status: 'ok', devices: d(false, false, false, false, false) },
  { id: 7, name: 'Pokój 7', floor: '1. piętro', temperature: '27.8', setpoint: '22', humidity: '38', status: 'alarm', devices: d(false, true, true, true, false) },
  { id: 8, name: 'Pokój 8', floor: '1. piętro', temperature: '24.5', setpoint: '22', humidity: '40', status: 'ok', devices: d(true, true, false, true, false) },
  { id: 9, name: 'Pokój 9', floor: '1. piętro', temperature: '16.2', setpoint: '20', humidity: '61', status: 'warning', devices: d(false, false, false, false, true) },
  { id: 10, name: 'Pokój 10', floor: '1. piętro', temperature: '21.0', setpoint: '21', humidity: '46', status: 'ok', devices: d(true, false, true, false, false) },
]