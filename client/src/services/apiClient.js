import axios from 'axios'

export const AUTH_TOKEN_KEY = 'eventloop_auth_token_v1'
export const AUTH_USER_KEY = 'eventloop_auth_user_v1'
export const AUTH_CHANGED_EVENT = 'eventloop:auth-changed'

/**
 * Shared Axios client foundation for EventLoop API integration.
 * Automatically attaches the JWT Bearer token from localStorage when signed in
 * and clears stale sessions on 401 responses.
 */
const apiClient = axios.create({
  baseURL: import.meta.env?.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined' && window.localStorage) {
    const token = window.localStorage.getItem(AUTH_TOKEN_KEY)
    if (token) {
      config.headers = config.headers || {}
      config.headers.Authorization = `Bearer ${token}`
    }
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const url = String(error?.config?.url || '')
    const isAuthAttempt =
      url.includes('/auth/login') || url.includes('/auth/register')

    if (status === 401 && !isAuthAttempt && typeof window !== 'undefined') {
      window.localStorage?.removeItem(AUTH_TOKEN_KEY)
      window.localStorage?.removeItem(AUTH_USER_KEY)
      window.dispatchEvent(new CustomEvent(AUTH_CHANGED_EVENT))
    }
    return Promise.reject(error)
  }
)

export default apiClient
