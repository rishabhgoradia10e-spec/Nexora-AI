import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { UserProfile } from '../types/user'
import { ApiService, AuthUserResponse } from '../services/api'

interface AuthContextType {
  user: UserProfile | null
  isAuthenticated: boolean
  isLoading: boolean
  requiresLegalReacceptance: boolean
  login: (email: string, password: string) => Promise<void>
  register: (
    fullName: string,
    email: string,
    password: string,
    targetRole?: string,
    acceptTerms?: boolean,
    acknowledgePrivacy?: boolean
  ) => Promise<void>
  logout: () => Promise<void>
  acceptLegalUpdates: () => Promise<void>
  updateProfile: (updated: Partial<UserProfile>) => Promise<UserProfile>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function mapAuthUserToEmptyProfile(authUser: AuthUserResponse): UserProfile {
  return {
    id: authUser.id,
    name: authUser.full_name,
    email: authUser.email,
    headline: '',
    location: '',
    bio: '',
    openToWork: true,
    skills: [],
    experience: [],
    education: [],
  }
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [requiresLegalReacceptance, setRequiresLegalReacceptance] = useState<boolean>(false)

  const loadAuthenticatedProfile = async (
    fallbackAuthUser?: AuthUserResponse
  ): Promise<UserProfile | null> => {
    const currentUser = await ApiService.getCurrentUser()
    if (!currentUser) {
      setRequiresLegalReacceptance(false)
      return fallbackAuthUser ? mapAuthUserToEmptyProfile(fallbackAuthUser) : null
    }
    setRequiresLegalReacceptance(Boolean(currentUser.requires_legal_reacceptance))
    try {
      return await ApiService.getProfile()
    } catch {
      return mapAuthUserToEmptyProfile(currentUser)
    }
  }

  useEffect(() => {
    let active = true
    const restoreSession = async () => {
      try {
        const profile = await loadAuthenticatedProfile()
        if (active) {
          setUser(profile)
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
    setRequiresLegalReacceptance(Boolean(verifiedUser.requires_legal_reacceptance))
    const profile = await ApiService.getProfile()
    setUser(profile)
  }

  const register = async (
    fullName: string,
    email: string,
    password: string,
    targetRole?: string,
    acceptTerms = true,
    acknowledgePrivacy = true
  ): Promise<void> => {
    const authUser = await ApiService.register(
      fullName,
      email,
      password,
      acceptTerms,
      acknowledgePrivacy
    )
    const verifiedUser = await ApiService.getCurrentUser()
    if (!verifiedUser) {
      setRequiresLegalReacceptance(Boolean(authUser.requires_legal_reacceptance))
      setUser(mapAuthUserToEmptyProfile(authUser))
      return
    }
    setRequiresLegalReacceptance(Boolean(verifiedUser.requires_legal_reacceptance))
    if (targetRole?.trim()) {
      const updated = await ApiService.updateProfile({ headline: targetRole.trim() })
      setUser(updated)
      return
    }
    const profile = await ApiService.getProfile()
    setUser(profile)
  }

  const logout = async (): Promise<void> => {
    try {
      await ApiService.logout()
    } finally {
      setRequiresLegalReacceptance(false)
      setUser(null)
    }
  }

  const acceptLegalUpdates = async (): Promise<void> => {
    const updated = await ApiService.acceptLegalUpdates()
    setRequiresLegalReacceptance(Boolean(updated.requires_legal_reacceptance))
  }

  const updateProfile = async (updated: Partial<UserProfile>): Promise<UserProfile> => {
    const saved = await ApiService.updateProfile({
      name: updated.name,
      headline: updated.headline,
      location: updated.location,
      bio: updated.bio,
      avatarUrl: updated.avatarUrl,
      openToWork: updated.openToWork,
      skills: updated.skills,
      experience: updated.experience,
      education: updated.education,
    })
    setUser(saved)
    return saved
  }

  const refreshProfile = async (): Promise<void> => {
    const profile = await ApiService.getProfile()
    setUser(profile)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        requiresLegalReacceptance,
        login,
        register,
        logout,
        acceptLegalUpdates,
        updateProfile,
        refreshProfile,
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
