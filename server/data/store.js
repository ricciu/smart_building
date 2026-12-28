import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// Trwały zapis ustawień (konta, nazwa budynku, nazwy i opisy pokoi). Stan urządzeń nadal mieszka
// w zewnętrznym API budynku. Dwa miejsca zapisu:
//  - lokalnie plik JSON; powstaje przy pierwszej zmianie, a usunięcie go przywraca wartości
//    domyślne. Zawiera skróty haseł, dlatego jest w .gitignore;
//  - na Vercelu Redis (Upstash), bo tam nie da się trwale zapisać pliku, a serwer działa
//    w wielu niezależnych kopiach. Włącza go obecność zmiennych KV_REST_API_* z integracji.
export class StorageError extends Error {}

const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN
const REDIS_KEY = 'smart-building'
// Odczyty w tym czasie korzystają z jednego pobrania (panel pyta o kilka rzeczy naraz).
const CACHE_MS = 2000

const redisBackend = {
  async command(...args) {
    try {
      const res = await fetch(REDIS_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
        body: JSON.stringify(args),
        signal: AbortSignal.timeout(5000),
      })
      const data = await res.json()
      if (!res.ok || data.error) throw new Error(data.error || `status ${res.status}`)
      return data.result
    } catch (err) {
      console.error('Redis:', err.message)
      throw new StorageError('Baza ustawień jest niedostępna. Spróbuj ponownie za chwilę.')
    }
  },
  async load() {
    // HGETALL zwraca płaską listę [pole, wartość, pole, wartość…]
    const flat = await this.command('HGETALL', REDIS_KEY)
    const data = {}
    for (let i = 0; i < flat.length; i += 2) data[flat[i]] = JSON.parse(flat[i + 1])
    return data
  },
  // Każde ustawienie to osobne pole, więc równoległe zapisy różnych pokoi się nie nadpisują.
  save(key, value) {
    return this.command('HSET', REDIS_KEY, key, JSON.stringify(value))
  },
}

const FILE =
  process.env.STORAGE_FILE || fileURLToPath(new URL('../storage/state.json', import.meta.url))

function loadFile() {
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

// Zapis obok i podmiana nazwy chroni plik przed ucięciem, gdy serwer zostanie wyłączony w trakcie.
function saveFile(next) {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true })
    fs.writeFileSync(`${FILE}.tmp`, JSON.stringify(next, null, 2), { mode: 0o600 })
    fs.renameSync(`${FILE}.tmp`, FILE)
  } catch (err) {
    if (process.env.VERCEL) {
      throw new StorageError('Zapis wymaga bazy: podłącz Upstash Redis do projektu na Vercelu.')
    }
    throw new StorageError(`Nie udało się zapisać zmian na serwerze (${err.code ?? err.message})`)
  }
}

const usesRedis = Boolean(REDIS_URL && REDIS_TOKEN)
let state = usesRedis ? {} : loadFile()
let pending = null // { at, promise } ostatniego pobrania z Redisa

// Wołane przed każdym zapytaniem (index.js): inna kopia serwera mogła w międzyczasie coś zmienić.
// `fresh`: przed zapisem nie wystarczą dane sprzed chwili.
export function refreshState({ fresh = false } = {}) {
  if (!usesRedis) return Promise.resolve()
  if (!fresh && pending && Date.now() - pending.at < CACHE_MS) return pending.promise

  const current = { at: Date.now() }
  current.promise = redisBackend.load().then(
    (data) => {
      if (pending === current) state = data // nowsze pobranie albo zapis ma pierwszeństwo
    },
    (err) => {
      if (pending === current) pending = null // następne zapytanie spróbuje od nowa
      throw err
    }
  )
  pending = current
  return current.promise
}

export const getStored = (key) => state[key]

// Kasuje wszystkie zapisane ustawienia oprócz `keep`, więc wracają wartości domyślne.
// W Redisie najpierw zapis `keep`, potem usunięcie reszty: po awarii w połowie można powtórzyć.
export async function clearStored(keep) {
  if (usesRedis) {
    for (const [key, value] of Object.entries(keep)) await redisBackend.save(key, value)
    pending = null
    const rest = Object.keys(state).filter((key) => !(key in keep))
    if (rest.length > 0) await redisBackend.command('HDEL', REDIS_KEY, ...rest)
    pending = null
  } else {
    saveFile(keep)
  }
  state = keep
}

// Najpierw zapis, potem pamięć: gdy się nie uda, serwer dalej działa na starych danych,
// zamiast udawać, że zmiana została zapisana.
export async function setStored(key, value) {
  if (usesRedis) {
    await redisBackend.save(key, value)
    pending = null
  } else {
    saveFile({ ...state, [key]: value })
  }
  state = { ...state, [key]: value }
}
