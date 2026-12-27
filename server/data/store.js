import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// Trwały zapis ustawień (konta, nazwa budynku, nazwy pokoi, piętra) w jednym pliku JSON, żeby
// przetrwały restart serwera. Stan urządzeń nadal mieszka w zewnętrznym API budynku.
// Plik powstaje przy pierwszej zmianie; usunięcie go przywraca wartości domyślne.
// Zawiera skróty haseł, dlatego jest w .gitignore.
const FILE =
  process.env.STORAGE_FILE || fileURLToPath(new URL('../storage/state.json', import.meta.url))

export class StorageError extends Error {}

function load() {
  let text
  try {
    text = fs.readFileSync(FILE, 'utf8')
  } catch (err) {
    if (err.code === 'ENOENT') return {}
    throw err // np. brak uprawnień: lepiej nie wystartować, niż później nadpisać dane domyślnymi
  }
  try {
    const data = JSON.parse(text)
    if (data && typeof data === 'object' && !Array.isArray(data)) return data
  } catch {
    // obsłużone niżej tak samo jak zła struktura
  }
  const backup = `${FILE}.uszkodzony-${Date.now()}`
  fs.renameSync(FILE, backup)
  console.error(`Plik z ustawieniami jest uszkodzony, odłożono go jako ${backup}. Start z domyślnymi.`)
  return {}
}

let state = load()

export const getStored = (key) => state[key]

// Najpierw plik, potem pamięć: gdy zapis się nie uda, serwer dalej działa na starych danych,
// zamiast udawać, że zmiana została zapisana. Zapis obok i podmiana nazwy chroni plik przed
// ucięciem, gdy serwer zostanie wyłączony w trakcie.
export function setStored(key, value) {
  const next = { ...state, [key]: value }
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true })
    fs.writeFileSync(`${FILE}.tmp`, JSON.stringify(next, null, 2), { mode: 0o600 })
    fs.renameSync(`${FILE}.tmp`, FILE)
  } catch (err) {
    throw new StorageError(`Nie udało się zapisać zmian na serwerze (${err.code ?? err.message})`)
  }
  state = next
}
