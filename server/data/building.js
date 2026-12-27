import { getStored, setStored } from './store.js'

// Nazwa budynku widoczna w nagłówku aplikacji.
let name = getStored('buildingName') ?? 'Karol But'

export const getBuildingName = () => name

export function setBuildingName(value) {
  setStored('buildingName', value)
  name = value
}
