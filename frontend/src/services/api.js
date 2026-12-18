const configuredBase = import.meta.env?.VITE_API_URL
const BASE = String(configuredBase || (import.meta.env?.PROD ? window.location.origin : '')).replace(/\/+$/, '')
const TOKEN_KEY = 'kk_token'

export const apiEnabled = Boolean(BASE)
export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (token) => (token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY))

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

let onUnauthorized = () => {}
export const setUnauthorizedHandler = (handler) => { onUnauthorized = handler }

export async function request(path, { method = 'GET', body, auth = true } = {}) {
  if (!apiEnabled) throw new ApiError('Backend belum dikonfigurasi.', 0)
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = getToken()
  if (auth && token) headers.Authorization = `Bearer ${token}`
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 35000)
  let response
  try {
    response = await fetch(`${BASE}/api/v1${path}`, {
      method, headers, signal: controller.signal,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (error) {
    const message = error?.name === 'AbortError'
      ? 'Permintaan melewati batas waktu. Coba lagi.'
      : 'Server tidak dapat dihubungi. Periksa koneksi lalu coba lagi.'
    throw new ApiError(message, 0)
  } finally {
    window.clearTimeout(timer)
  }
  let payload = null
  try { payload = await response.json() } catch { /* response kosong atau bukan JSON */ }
  if (!response.ok || payload?.success === false) {
    if (response.status === 401 && auth) onUnauthorized()
    if (response.status === 429) throw new ApiError('Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.', 429)
    throw new ApiError(payload?.message || payload?.error || `Permintaan gagal (HTTP ${response.status}).`, response.status)
  }
  return payload?.data
}

export const api = {
  login: (username, password) => request('/auth/login', { method: 'POST', body: { username, password }, auth: false }),
  bootstrap: () => request('/bootstrap'),
  saveMenu: (id, body) => request(id ? `/menus/${id}` : '/menus', { method: id ? 'PUT' : 'POST', body }),
  toggleMenu: (id) => request(`/menus/${id}/toggle`, { method: 'PATCH' }),
  createBahan: (body) => request('/bahan', { method: 'POST', body }),
  updateBahan: (id, body) => request(`/bahan/${id}`, { method: 'PUT', body }),
  stockIn: (id, body) => request(`/bahan/${id}/in`, { method: 'POST', body }),
  stockOut: (id, body) => request(`/bahan/${id}/out`, { method: 'POST', body }),
  createOrder: (body) => request('/orders', { method: 'POST', body }),
  resetDemo: () => request('/reset-demo', { method: 'POST' }),
  aiInference: (body) => request('/ai/inference', { method: 'POST', body }),
}
