import axios from 'axios'

const TOKEN_KEY = 'lms_access_token'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api/v1',
  headers: { 'Content-Type': 'application/json' },
})

const PUBLIC_AUTH_PATHS = ['/auth/login', '/auth/register']

api.interceptors.request.use((config) => {
  const url = config.url ?? ''
  const isPublicAuth = PUBLIC_AUTH_PATHS.some((path) => url.includes(path))
  if (isPublicAuth) {
    return config
  }

  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export { TOKEN_KEY }
