const configuredBase = import.meta.env?.VITE_API_BASE_URL || import.meta.env?.VITE_API_URL
export const resolveApiBase = (configured) => {
  const candidate = String(configured || '').trim().replace(/\/+$/, '')
  if (!candidate) return ''
  const origin = candidate.replace(/(?:\/api(?:\/v1)?)+$/i, '').replace(/\/+$/, '')
  return `${origin}/api/v1`
}
export const buildApiUrl = (base, path) => `${base}${path.startsWith('/') ? path : `/${path}`}`
export const getApiErrorMessage = (payload) => {
  const readable = (value) => {
    if (typeof value === 'string') return value.trim()
    if (Array.isArray(value)) return value.map(readable).filter(Boolean).join(' ')
    if (value && typeof value === 'object') {
      for (const key of ['message', 'error', 'details', 'detail']) {
        const message = readable(value[key])
        if (message) return message
      }
    }
    return ''
  }
  return readable(payload?.message) || readable(payload?.error) || readable(payload?.errors)
}

const BASE = resolveApiBase(configuredBase)
const TOKEN_KEY = 'kk_token'

export const apiEnabled = Boolean(BASE)
export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (token) => (token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY))

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(typeof message === 'string' && message.trim() ? message : 'Permintaan gagal. Silakan coba lagi.')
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
    response = await fetch(buildApiUrl(BASE, path), {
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
    throw new ApiError(getApiErrorMessage(payload) || `Permintaan gagal (HTTP ${response.status}).`, response.status)
  }
  return payload?.data
}

export const api = {
  login: (username, password) => request('/auth/login', { method: 'POST', body: { username, password }, auth: false }),
  listUsers: (page = 1, limit = 100) => request(`/users?page=${page}&limit=${limit}`),
  createUser: (body) => request('/users', { method: 'POST', body }),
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
