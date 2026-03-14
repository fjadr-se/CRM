import { useEffect, useState } from 'react'
import { apiRequest } from '../lib/api'

export default function useAuth() {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)

  const loadMe = async () => {
    try {
      const me = await apiRequest('/api/auth/me')
      setUser(me)
    } catch {
      setUser(null)
    } finally {
      setAuthLoading(false)
    }
  }

  useEffect(() => {
    loadMe()
  }, [])

  const login = async credentials => {
    setActionLoading(true)
    try {
      const data = await apiRequest('/api/auth/login', { method: 'POST', body: credentials })
      setUser(data?.user || null)
    } finally {
      setActionLoading(false)
    }
  }

  const register = async payload => {
    setActionLoading(true)
    try {
      await apiRequest('/api/auth/register', { method: 'POST', body: payload })
    } finally {
      setActionLoading(false)
    }
  }

  const logout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' })
    setUser(null)
  }

  const updateProfile = async payload => {
    const updatedUser = await apiRequest('/api/auth/me', { method: 'PATCH', body: payload })
    setUser(updatedUser)
    return updatedUser
  }

  return {
    user,
    authLoading,
    actionLoading,
    login,
    register,
    logout,
    updateProfile
  }
}
