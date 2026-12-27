import { hasAccounts } from './data/users.js'

// Czego brakuje, żeby serwer mógł działać. Na Vercelu łatwo zapomnieć o zmiennej, a bez tej listy
// użytkownik widziałby tylko "Coś poszło nie tak". Nazwy zmiennych nie są tajne, wartości tak.
export function getMissingConfig() {
  const missing = ['JWT_SECRET', 'BUILDING_API_URL', 'BUILDING_ID'].filter((name) => !process.env[name])
  if (!hasAccounts()) missing.push('ADMIN_PASSWORD (min. 8 znaków)')
  return missing
}
