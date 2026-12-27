import { getStored, setStored } from './store.js'

// Nazwa budynku widoczna w nagłówku aplikacji.
export const getBuildingName = () => getStored('buildingName') ?? 'Karol But'
export const setBuildingName = (value) => setStored('buildingName', value)
