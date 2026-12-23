import axios from 'axios'

const normalizeBase = (url) => {
  if (!url) return null
  return url.replace(/\/+$/, '')
}

const apiBase =
  normalizeBase(import.meta.env.VITE_API_BASE_URL) ||
  (import.meta.env.VITE_BACKEND_URL ? `${normalizeBase(import.meta.env.VITE_BACKEND_URL)}/api/v1` : null) ||
  'https://app.fgxlogistics.com/api/v1'

const api = axios.create({
  baseURL: apiBase,
  timeout: 45000,
})

api.interceptors.request.use((config) => {
  config.headers.Accept = 'application/json'
  return config
})

export default api
