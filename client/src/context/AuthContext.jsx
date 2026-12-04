import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { AuthContext } from './useAuth.js'
import {
  AUTH_CHANGED_EVENT,
  changeMyPassword,
  clearSession,
  fetchCurrentUser,
  getStoredToken,
  getStoredUser,
  loginUser,
  logoutUser,
  registerCustomer,
  registerSupplier,
  syncSessionStores,
  updateMyProfile,
} from '../services/authService.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const token = getStoredToken()
    const cached = token ? getStoredUser() : null
    if (cached) syncSessionStores(cached, cached.supplierProfile || null)
    return cached
  })
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()))

  const refreshMe = useCallback(async () => {
    const token = getStoredToken()
    if (!token) {
      setUser(null)
      setLoading(false)
      return { ok: false }
    }
    const res = await fetchCurrentUser()
    if (res.ok) {
      setUser(res.data.user)
    } else if (res.status === 401 || res.status === 403) {
      setUser(null)
    }
    setLoading(false)
    return res
  }, [])

  useEffect(() => {
    let active = true
    const init = async () => {
      if (!getStoredToken()) {
        if (active) setLoading(false)
        return
      }
      const res = await fetchCurrentUser()
      if (!active) return
      if (res.ok) {
        setUser(res.data.user)
      } else if (res.status === 401 || res.status === 403) {
        clearSession()
        setUser(null)
      }
      setLoading(false)
    }
    init()

    const handleAuthChanged = () => {
      const token = getStoredToken()
      setUser(token ? getStoredUser() : null)
    }
    window.addEventListener(AUTH_CHANGED_EVENT, handleAuthChanged)
    return () => {
      active = false
      window.removeEventListener(AUTH_CHANGED_EVENT, handleAuthChanged)
    }
  }, [])

  const login = useCallback(async (credentials) => {
    const res = await loginUser(credentials)
    if (res.ok) {
      setUser(res.data.user)
    }
    return res
  }, [])

  const registerAsCustomer = useCallback(async (payload) => {
    const res = await registerCustomer(payload)
    if (res.ok) {
      setUser(res.data.user)
    }
    return res
  }, [])

  const registerAsSupplier = useCallback(async (payload) => {
    const res = await registerSupplier(payload)
    if (res.ok) {
      setUser(res.data.user)
    }
    return res
  }, [])

  const logout = useCallback(async () => {
    await logoutUser()
    setUser(null)
  }, [])

  const updateProfile = useCallback(async (payload) => {
    const res = await updateMyProfile(payload)
    if (res.ok) {
      setUser(res.data.user)
    }
    return res
  }, [])

  const changePassword = useCallback(async (payload) => {
    return changeMyPassword(payload)
  }, [])

  const value = useMemo(
    () => ({
      user,
      supplierProfile: user?.supplierProfile || null,
      role: user?.role || null,
      isAuthenticated: Boolean(user && getStoredToken()),
      loading,
      login,
      registerCustomer: registerAsCustomer,
      registerSupplier: registerAsSupplier,
      logout,
      refreshMe,
      updateProfile,
      changePassword,
    }),
    [
      user,
      loading,
      login,
      registerAsCustomer,
      registerAsSupplier,
      logout,
      refreshMe,
      updateProfile,
      changePassword,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
