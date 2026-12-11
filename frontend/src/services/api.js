import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const access = localStorage.getItem('accessToken')
  if (access) {
    config.headers.Authorization = `Bearer ${access}`
  }
  return config
})

let refreshPromise = null

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    if (
      error.response?.status !== 401 ||
      originalRequest?.url?.includes('/auth/token/refresh/') ||
      originalRequest?._retry
    ) {
      return Promise.reject(error)
    }

    originalRequest._retry = true
    const refresh = localStorage.getItem('refreshToken')
    if (!refresh) {
      localStorage.clear()
      window.location.assign('/login')
      return Promise.reject(error)
    }

    try {
      refreshPromise ||= axios.post(`${API_BASE_URL}/auth/token/refresh/`, { refresh })
      const response = await refreshPromise
      refreshPromise = null
      localStorage.setItem('accessToken', response.data.access)
      if (response.data.refresh) {
        localStorage.setItem('refreshToken', response.data.refresh)
      }
      originalRequest.headers.Authorization = `Bearer ${response.data.access}`
      return api(originalRequest)
    } catch (refreshError) {
      refreshPromise = null
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('chatUser')
      window.location.assign('/login')
      return Promise.reject(refreshError)
    }
  },
)

export default api
