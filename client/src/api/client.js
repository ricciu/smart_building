// lokalnie serwer działa na osobnym porcie; po wdrożeniu (vercel.json) pod tym samym adresem
const API_URL = import.meta.env.DEV ? 'http://localhost:3001/api' : '/api'
const TOKEN_KEY = 'sb_token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

// AuthContext podpina tu wylogowanie: 401 oznacza, że serwer nie uznaje już tego tokenu (wygasł
// albo konto zablokowano), więc ponawianie zapytań nic nie da.
let onUnauthorized = () => {}
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler
}

async function request(path, options = {}) {
  const token = getToken()
  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })
  } catch {
    // fetch odrzuca tylko błędy sieci, z angielskim komunikatem przeglądarki ("Failed to fetch")
    throw new Error('Brak połączenia z serwerem')
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    // zapytanie z poprzedniej sesji (inny token) nie może wylogować nowej; przy logowaniu tokenu nie ma
    if (response.status === 401 && token && token === getToken()) onUnauthorized()
    // `status` pozwala odróżnić odrzucony token (401) od awarii; przy błędzie sieci go nie ma.
    // `field`: pole formularza, którego dotyczy błąd (jeśli serwer je wskazał)
    throw Object.assign(new Error(data.message || 'Coś poszło nie tak'), {
      status: response.status,
      field: data.field,
    })
  }
  return data
}

export const api = {
  login: (login, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ login, password }) }),
  me: () => request('/auth/me'),
  changePassword: (currentPassword, newPassword) =>
    request('/auth/password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  getRooms: () => request('/rooms'),
  getOutside: () => request('/rooms/outside'),
  updateRoom: (id, changes) =>
    request(`/rooms/${id}`, { method: 'PATCH', body: JSON.stringify(changes) }),
  updateRoomInfo: (id, info) =>
    request(`/rooms/${id}/info`, { method: 'PATCH', body: JSON.stringify(info) }),
  resetRooms: () => request('/rooms/reset', { method: 'POST' }),
  getBuilding: () => request('/building'),
  renameBuilding: (name) =>
    request('/building/name', { method: 'PATCH', body: JSON.stringify({ name }) }),
  factoryReset: () => request('/building/factory-reset', { method: 'POST' }),
  getUsers: () => request('/users'),
  createUser: (data) => request('/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id, data) =>
    request(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteUser: (id) => request(`/users/${id}`, { method: 'DELETE' }),
}
