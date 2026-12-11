import { createContext, useContext, useMemo, useState } from 'react'

const AuthContext = createContext(null)

function readUser() {
  try {
    return JSON.parse(localStorage.getItem('chatUser'))
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser)

  const isAuthenticated = Boolean(localStorage.getItem('accessToken') && user)

  const saveSession = (payload) => {
    localStorage.setItem('accessToken', payload.access)
    localStorage.setItem('refreshToken', payload.refresh)
    localStorage.setItem('chatUser', JSON.stringify(payload.user))
    setUser(payload.user)
  }

  const logout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('chatUser')
    setUser(null)
  }

  const value = useMemo(
    () => ({ user, isAuthenticated, saveSession, logout }),
    [user, isAuthenticated],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
