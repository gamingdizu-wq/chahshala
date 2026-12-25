import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import {
  AuthContext,
  type AuthActionResult,
  type AuthContextValue,
} from '@/context/auth-context'
import type {
  LoyaltySummary,
  NotificationPreferences,
  ReferralEntry,
  SubscriptionPreview,
  UserProfile,
  UserRole,
} from '@/types/auth'

const AUTH_STORAGE = {
  demoUser: 'aetherbite-demo-user-v1',
  demoRoles: 'aetherbite-demo-roles-v1',
  demoBuildings: 'aetherbite-demo-buildings-v1',
  prefs: 'aetherbite-notif-prefs-v1',
}

const DEFAULT_PREFS: NotificationPreferences = {
  inApp: true,
  emailUpdates: true,
  whatsappUpdates: true,
  smsUpdates: false,
  promotionalMarketing: false,
}

const DEFAULT_LOYALTY: LoyaltySummary = {
  pointsBalance: 320,
  tier: 'Silver',
  referralCount: 2,
  lifetimeCreditsEarned: 520,
}

const DEFAULT_SUBSCRIPTIONS: SubscriptionPreview[] = [
  {
    id: 'sub-demo-1',
    planName: 'Executive Weekday Lunch Plan',
    cadence: 'Weekly',
    status: 'Active',
    remainingMeals: 4,
    nextDeliveryLabel: 'Tomorrow • 12:45 PM',
  },
]

const DEFAULT_REFERRALS: ReferralEntry[] = [
  {
    id: 'ref-1',
    referredName: 'Priya Menon',
    status: 'Credited',
    rewardPoints: 100,
    dateLabel: 'Last week',
  },
  {
    id: 'ref-2',
    referredName: 'Arjun Patel',
    status: 'Credited',
    rewardPoints: 100,
    dateLabel: '2 weeks ago',
  },
]

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeStorage<T>(key: string, value: T | null): void {
  if (typeof window === 'undefined') return
  try {
    if (value === null) {
      window.localStorage.removeItem(key)
    } else {
      window.localStorage.setItem(key, JSON.stringify(value))
    }
  } catch {
    // Ignore storage errors
  }
}

function formatIndianPhoneE164(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.length === 10) return `+91${digits}`
  if (digits.startsWith('91') && digits.length === 12) return `+${digits}`
  return `+${digits}`
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() =>
    isSupabaseConfigured ? null : readStorage<UserProfile | null>(AUTH_STORAGE.demoUser, null),
  )
  const [roles, setRoles] = useState<UserRole[]>(() =>
    isSupabaseConfigured ? [] : readStorage<UserRole[]>(AUTH_STORAGE.demoRoles, []),
  )
  const [assignedBuildingIds, setAssignedBuildingIds] = useState<string[]>(() =>
    isSupabaseConfigured ? [] : readStorage<string[]>(AUTH_STORAGE.demoBuildings, []),
  )
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured)
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences>(() =>
    readStorage<NotificationPreferences>(AUTH_STORAGE.prefs, DEFAULT_PREFS),
  )

  const hydrateFromSupabaseUser = useCallback(async (authUserId: string, email: string, phone: string, emailVerified: boolean) => {
    if (!supabase) return
    const [{ data: profileRow }, { data: roleRows }, { data: prefRow }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', authUserId).maybeSingle(),
      supabase.from('user_roles').select('role, assigned_building_id').eq('user_id', authUserId),
      supabase.from('notification_preferences').select('*').eq('user_id', authUserId).maybeSingle(),
    ])

    setUser({
      id: authUserId,
      email: profileRow?.email ?? email,
      fullName: profileRow?.full_name ?? '',
      phoneNumber: profileRow?.phone_number ?? phone,
      companyName: profileRow?.company_name ?? '',
      defaultBuildingId: profileRow?.default_building_id ?? 'bld-cyber-a',
      avatarUrl: profileRow?.avatar_url ?? undefined,
      referralCode: profileRow?.referral_code ?? `AETHER-${authUserId.slice(0, 6).toUpperCase()}`,
      emailVerified,
      isDemoAccount: false,
      createdAt: profileRow?.created_at ?? new Date().toISOString(),
    })

    const mappedRoles = (roleRows ?? []).map((r) => r.role as UserRole)
    setRoles(mappedRoles.length > 0 ? mappedRoles : ['customer'])
    const mappedBuildings = (roleRows ?? [])
      .map((r) => r.assigned_building_id as string | null)
      .filter((id): id is string => Boolean(id))
    setAssignedBuildingIds(mappedBuildings)

    if (prefRow) {
      setNotificationPrefs({
        inApp: Boolean(prefRow.in_app),
        emailUpdates: Boolean(prefRow.email_updates),
        whatsappUpdates: Boolean(prefRow.whatsapp_updates),
        smsUpdates: Boolean(prefRow.sms_updates),
        promotionalMarketing: Boolean(prefRow.promotional_marketing),
      })
    }
  }, [])

  useEffect(() => {
    if (!supabase) return
    let active = true

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      const sessionUser = data.session?.user
      if (sessionUser) {
        hydrateFromSupabaseUser(
          sessionUser.id,
          sessionUser.email ?? '',
          sessionUser.phone ?? '',
          Boolean(sessionUser.email_confirmed_at),
        ).finally(() => {
          if (active) setIsLoading(false)
        })
      } else {
        setIsLoading(false)
      }
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const sessionUser = session?.user
      if (sessionUser) {
        hydrateFromSupabaseUser(
          sessionUser.id,
          sessionUser.email ?? '',
          sessionUser.phone ?? '',
          Boolean(sessionUser.email_confirmed_at),
        )
      } else {
        setUser(null)
        setRoles([])
      }
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [hydrateFromSupabaseUser])

  const signInWithEmail = useCallback(async (email: string, password: string): Promise<AuthActionResult> => {
    if (!supabase) {
      return {
        ok: false,
        message: 'Supabase environment variables are not configured. Use Demo Customer Sign-In below or add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      }
    }
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) {
      return { ok: false, message: error.message }
    }
    return { ok: true, message: 'Signed in successfully.' }
  }, [])

  const signUpWithEmail = useCallback<AuthContextValue['signUpWithEmail']>(async (params) => {
    if (!supabase) {
      const demoUser: UserProfile = {
        id: `demo-${Date.now()}`,
        email: params.email.trim(),
        fullName: params.fullName.trim(),
        phoneNumber: params.phoneNumber.trim(),
        companyName: params.companyName?.trim() ?? 'AetherLabs Tech',
        defaultBuildingId: 'bld-cyber-a',
        referralCode: `AETHER-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
        emailVerified: true,
        isDemoAccount: true,
        createdAt: new Date().toISOString(),
      }
      setUser(demoUser)
      setRoles(['customer'])
      writeStorage(AUTH_STORAGE.demoUser, demoUser)
      writeStorage(AUTH_STORAGE.demoRoles, ['customer'])
      return {
        ok: true,
        message: 'Demo customer account created locally (Supabase not configured).',
      }
    }

    const { error } = await supabase.auth.signUp({
      email: params.email.trim(),
      password: params.password,
      options: {
        data: {
          full_name: params.fullName.trim(),
          phone_number: params.phoneNumber.trim(),
          company_name: params.companyName?.trim() ?? '',
          referred_by_code: params.referralCode?.trim() ?? '',
        },
      },
    })
    if (error) {
      return { ok: false, message: error.message }
    }
    return {
      ok: true,
      message: 'Account created! Please check your email inbox to verify your address.',
    }
  }, [])

  const requestPhoneOtp = useCallback(async (phone: string): Promise<AuthActionResult> => {
    if (!supabase) {
      return {
        ok: true,
        message: `Demo OTP mode active: enter 123456 to verify ${formatIndianPhoneE164(phone)}.`,
      }
    }
    const { error } = await supabase.auth.signInWithOtp({
      phone: formatIndianPhoneE164(phone),
    })
    if (error) {
      return { ok: false, message: error.message }
    }
    return { ok: true, message: '6-digit verification code sent via SMS.' }
  }, [])

  const verifyPhoneOtp = useCallback(async (phone: string, token: string): Promise<AuthActionResult> => {
    if (!supabase) {
      if (token.trim() !== '123456') {
        return { ok: false, message: 'In demo mode, use OTP code 123456.' }
      }
      const demoPhoneUser: UserProfile = {
        id: 'demo-phone-user',
        email: 'phone-customer@aetherbite.demo',
        fullName: 'Rohan Sharma',
        phoneNumber: phone.replace(/\D/g, '').slice(-10),
        companyName: 'AetherLabs Tech Pvt Ltd',
        defaultBuildingId: 'bld-cyber-a',
        referralCode: 'AETHER-OTP91',
        emailVerified: true,
        isDemoAccount: true,
        createdAt: new Date().toISOString(),
      }
      setUser(demoPhoneUser)
      setRoles(['customer'])
      writeStorage(AUTH_STORAGE.demoUser, demoPhoneUser)
      writeStorage(AUTH_STORAGE.demoRoles, ['customer'])
      return { ok: true, message: 'Phone verified in Demo Mode.' }
    }

    const { error } = await supabase.auth.verifyOtp({
      phone: formatIndianPhoneE164(phone),
      token: token.trim(),
      type: 'sms',
    })
    if (error) {
      return { ok: false, message: error.message }
    }
    return { ok: true, message: 'Phone verified and signed in.' }
  }, [])

  const sendPasswordRecovery = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!supabase) {
      return {
        ok: true,
        message: `Demo mode: password recovery email would be sent to ${email.trim()} when Supabase is connected.`,
      }
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth?mode=recovery`,
    })
    if (error) {
      return { ok: false, message: error.message }
    }
    return { ok: true, message: 'Password recovery instructions sent to your email.' }
  }, [])

  const signInDemoCustomer = useCallback(
    (role: UserRole = 'customer', buildingIds: string[] = []) => {
      const demoUser: UserProfile = {
        id: `demo-${role}`,
        email: `${role}@aetherbite.demo`,
        fullName: role === 'customer' ? 'Rohan Sharma' : `Demo ${role.replace('_', ' ')}`,
        phoneNumber: '9876501234',
        companyName: 'AetherLabs Tech Pvt Ltd',
        defaultBuildingId: buildingIds[0] ?? 'bld-cyber-a',
        referralCode: 'AETHER-ROHAN1',
        emailVerified: true,
        isDemoAccount: true,
        createdAt: new Date().toISOString(),
      }
      const nextRoles: UserRole[] = role === 'customer' ? ['customer'] : ['customer', role]
      setUser(demoUser)
      setRoles(nextRoles)
      setAssignedBuildingIds(buildingIds)
      writeStorage(AUTH_STORAGE.demoUser, demoUser)
      writeStorage(AUTH_STORAGE.demoRoles, nextRoles)
      writeStorage(AUTH_STORAGE.demoBuildings, buildingIds)
    },
    [],
  )

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut()
    }
    setUser(null)
    setRoles([])
    setAssignedBuildingIds([])
    writeStorage(AUTH_STORAGE.demoUser, null)
    writeStorage(AUTH_STORAGE.demoRoles, null)
    writeStorage(AUTH_STORAGE.demoBuildings, null)
  }, [])

  const updateProfile = useCallback<AuthContextValue['updateProfile']>(
    async (patch) => {
      if (!user) return { ok: false, message: 'Not signed in.' }
      const updated: UserProfile = { ...user, ...patch }
      setUser(updated)
      if (!supabase || user.isDemoAccount) {
        writeStorage(AUTH_STORAGE.demoUser, updated)
        return { ok: true, message: 'Profile saved locally.' }
      }
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: updated.fullName,
          phone_number: updated.phoneNumber,
          company_name: updated.companyName,
          default_building_id: updated.defaultBuildingId,
        })
        .eq('id', user.id)
      if (error) {
        return { ok: false, message: error.message }
      }
      return { ok: true, message: 'Profile updated in Supabase.' }
    },
    [user],
  )

  const updateNotificationPrefs = useCallback(
    async (prefs: NotificationPreferences) => {
      setNotificationPrefs(prefs)
      writeStorage(AUTH_STORAGE.prefs, prefs)
      if (supabase && user && !user.isDemoAccount) {
        await supabase.from('notification_preferences').upsert({
          user_id: user.id,
          in_app: prefs.inApp,
          email_updates: prefs.emailUpdates,
          whatsapp_updates: prefs.whatsappUpdates,
          sms_updates: prefs.smsUpdates,
          promotional_marketing: prefs.promotionalMarketing,
        })
      }
    },
    [user],
  )

  const hasRole = useCallback(
    (allowed: UserRole[]) => allowed.some((r) => roles.includes(r)),
    [roles],
  )

  const canManageBuilding = useCallback(
    (buildingId: string) => {
      if (roles.includes('super_admin') || roles.includes('business_owner')) {
        return true
      }
      if (roles.includes('branch_manager') && assignedBuildingIds.length > 0) {
        return assignedBuildingIds.includes(buildingId)
      }
      return !isSupabaseConfigured && roles.length === 0
    },
    [assignedBuildingIds, roles],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      roles,
      assignedBuildingIds,
      isLoading,
      isAuthenticated: Boolean(user),
      isSupabaseLive: isSupabaseConfigured,
      allowGuestCheckout: true,
      notificationPrefs,
      loyalty: DEFAULT_LOYALTY,
      subscriptions: DEFAULT_SUBSCRIPTIONS,
      referrals: DEFAULT_REFERRALS,
      signInWithEmail,
      signUpWithEmail,
      requestPhoneOtp,
      verifyPhoneOtp,
      sendPasswordRecovery,
      signInDemoCustomer,
      signOut,
      updateProfile,
      updateNotificationPrefs,
      hasRole,
      canManageBuilding,
    }),
    [
      user,
      roles,
      assignedBuildingIds,
      isLoading,
      notificationPrefs,
      signInWithEmail,
      signUpWithEmail,
      requestPhoneOtp,
      verifyPhoneOtp,
      sendPasswordRecovery,
      signInDemoCustomer,
      signOut,
      updateProfile,
      updateNotificationPrefs,
      hasRole,
      canManageBuilding,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
