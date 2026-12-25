import { createContext, useContext } from 'react'
import type {
  LoyaltySummary,
  NotificationPreferences,
  ReferralEntry,
  SubscriptionPreview,
  UserProfile,
  UserRole,
} from '@/types/auth'

export interface AuthActionResult {
  ok: boolean
  message: string
}

export interface AuthContextValue {
  user: UserProfile | null
  roles: UserRole[]
  assignedBuildingIds: string[]
  isLoading: boolean
  isAuthenticated: boolean
  isSupabaseLive: boolean
  allowGuestCheckout: boolean
  notificationPrefs: NotificationPreferences
  loyalty: LoyaltySummary
  subscriptions: SubscriptionPreview[]
  referrals: ReferralEntry[]
  signInWithEmail: (email: string, password: string) => Promise<AuthActionResult>
  signUpWithEmail: (params: {
    email: string
    password: string
    fullName: string
    phoneNumber: string
    companyName?: string
    referralCode?: string
  }) => Promise<AuthActionResult>
  requestPhoneOtp: (phone: string) => Promise<AuthActionResult>
  verifyPhoneOtp: (phone: string, token: string) => Promise<AuthActionResult>
  sendPasswordRecovery: (email: string) => Promise<AuthActionResult>
  signInDemoCustomer: (role?: UserRole, assignedBuildingIds?: string[]) => void
  signOut: () => Promise<void>
  updateProfile: (patch: Partial<Pick<UserProfile, 'fullName' | 'phoneNumber' | 'companyName' | 'defaultBuildingId'>>) => Promise<AuthActionResult>
  updateNotificationPrefs: (prefs: NotificationPreferences) => Promise<void>
  hasRole: (allowed: UserRole[]) => boolean
  canManageBuilding: (buildingId: string) => boolean
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
