import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { UserProfile } from '../types/user'
import { ApiService, AuthUserResponse } from '../services/api'
import { initialUserProfile } from '../services/mockData'

interface AuthContextType {
  user: UserProfile | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (
    fullName: string,
    email: string,
    password: string,
    targetRole?: string
  ) => Promise<void>
  logout: () => Promise<void>
  updateProfile: (updated: Partial<UserProfile>) => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function mapAuthUserToProfile(authUser: AuthUserResponse, targetRole?: string): UserProfile {
  return {
    ...initialUserProfile,
    id: authUser.id,
    name: authUser.full_name,
    email: authUser.email,
    headline: targetRole?.trim() || initialUserProfile.headline,
  }
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  useEffect(() => {
    let active = true
    const restoreSession = async () => {
      try {
        const currentUser = await ApiService.getCurrentUser()
        if (active) {
          setUser(currentUser ? mapAuthUserToProfile(currentUser) : null)
        }
      } catch {
        if (active) {
          setUser(null)
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    restoreSession()
    return () => {
      active = false
    }
  }, [])

  const login = async (email: string, password: string): Promise<void> => {
    await ApiService.login(email, password)
    const verifiedUser = await ApiService.getCurrentUser()
    if (!verifiedUser) {
      throw new Error(
        'Authentication cookie was not preserved by your browser. Please ensure third-party cookies are enabled for this site.'
      )
    }
    setUser(mapAuthUserToProfile(verifiedUser))
  }

  const register = async (
    fullName: string,
    email: string,
    password: string,
    targetRole?: string
  ): Promise<void> => {
    const authUser = await ApiService.register(fullName, email, password)
    const verifiedUser = await ApiService.getCurrentUser()
    setUser(mapAuthUserToProfile(verifiedUser || authUser, targetRole))
  }

  const logout = async (): Promise<void> => {
    try {
      await ApiService.logout()
    } finally {
      setUser(null)
    }
  }

  const updateProfile = (updated: Partial<UserProfile>) => {
    setUser((prev) => (prev ? { ...prev, ...updated } : null))
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
