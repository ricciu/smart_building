const base = () => process.env.BUILDING_API_URL
const buildingId = () => process.env.BUILDING_ID

async function call(action, { method = 'GET', roomId, body } = {}) {
  let url = `${base()}?action=${action}&building_id=${encodeURIComponent(buildingId())}`
  if (roomId) url += `&room_id=${encodeURIComponent(roomId)}`

  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => null)

  if (!res.ok || !data?.success) {
    throw Object.assign(new Error(data?.message || `Błąd API budynku (${res.status})`), {
      status: res.status,
    })
  }
  return data
}

export const getBuilding = () => call('building')
export const patchRoom = (roomId, body) => call('room', { method: 'PATCH', roomId, body })
export const resetBuilding = () => call('reset', { method: 'POST' })

export async function ensureBuilding() {
  try {
    await getBuilding()
  } catch (err) {
    if (err.status !== 404) throw err // awaria, a nie brak budynku
    await call('create', { method: 'POST', body: { building_id: buildingId() } })
    console.log(`Utworzono budynek ${buildingId()}`)
  }
}