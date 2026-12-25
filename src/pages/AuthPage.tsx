import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'
import { PageTransition } from '@/components/ui/states'

type AuthTab = 'login' | 'register' | 'otp' | 'recovery'

export function AuthPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const nextPath = searchParams.get('next') ?? '/profile'

  const {
    isSupabaseLive,
    signInWithEmail,
    signUpWithEmail,
    requestPhoneOtp,
    verifyPhoneOtp,
    sendPasswordRecovery,
    signInDemoCustomer,
  } = useAuth()

  const [tab, setTab] = useState<AuthTab>('login')
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null)
  const [busy, setBusy] = useState(false)

  // Email Login / Recovery state
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  // Registration extra state
  const [fullName, setFullName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [referralCode, setReferralCode] = useState('')

  // Phone OTP state
  const [otpPhone, setOtpPhone] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [otpSent, setOtpSent] = useState(false)

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setStatus(null)
    const res = await signInWithEmail(email, password)
    setStatus(res)
    setBusy(false)
    if (res.ok) navigate(nextPath)
  }

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setStatus(null)
    const res = await signUpWithEmail({
      email,
      password,
      fullName,
      phoneNumber,
      companyName,
      referralCode,
    })
    setStatus(res)
    setBusy(false)
    if (res.ok && !isSupabaseLive) navigate(nextPath)
  }

  const handleRequestOtp = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setStatus(null)
    const res = await requestPhoneOtp(otpPhone)
    setStatus(res)
    if (res.ok) setOtpSent(true)
    setBusy(false)
  }

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setStatus(null)
    const res = await verifyPhoneOtp(otpPhone, otpCode)
    setStatus(res)
    setBusy(false)
    if (res.ok) navigate(nextPath)
  }

  const handleRecovery = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setStatus(null)
    const res = await sendPasswordRecovery(email)
    setStatus(res)
    setBusy(false)
  }

  const handleDemoLogin = () => {
    signInDemoCustomer('customer')
    navigate(nextPath)
  }

  return (
    <PageTransition className="mx-auto max-w-xl space-y-6">
      <div className="text-center space-y-2">
        <Badge variant={isSupabaseLive ? 'success' : 'warning'}>
          {isSupabaseLive ? 'Supabase Live Auth Connected' : 'Local Demo Auth Mode'}
        </Badge>
        <h1 className="font-display text-3xl font-extrabold">
          Customer Account &amp; Office Sign-In
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Access saved office addresses, order history, one-click reorder, loyalty points, and
          notification preferences.
        </p>
      </div>

      <GlassCard variant="elevated" glowBorder className="space-y-5">
        {/* Mode Tabs */}
        <div
          className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-1"
          role="tablist"
          aria-label="Authentication methods"
        >
          {(
            [
              { id: 'login', label: 'Sign In' },
              { id: 'register', label: 'Register' },
              { id: 'otp', label: 'Phone OTP' },
              { id: 'recovery', label: 'Reset' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => {
                setTab(item.id)
                setStatus(null)
              }}
              className={cn(
                'rounded-xl py-2 text-xs font-semibold transition cursor-pointer',
                tab === item.id
                  ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {status && (
          <div
            role="status"
            className={cn(
              'rounded-xl border px-3.5 py-2.5 text-xs font-medium',
              status.ok
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-400',
            )}
          >
            {status.message}
          </div>
        )}

        {tab === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <GlassInput
              label="Work Email"
              type="email"
              required
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
            />
            <GlassInput
              label="Password"
              type="password"
              required
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
            />
            <Button type="submit" variant="primary" size="lg" loading={busy} className="w-full">
              Sign In with Email
            </Button>
          </form>
        )}

        {tab === 'register' && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <GlassInput
                label="Full Name"
                required
                placeholder="Rohan Sharma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              <GlassInput
                label="Mobile Number"
                required
                placeholder="9876501234"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
              />
            </div>
            <GlassInput
              label="Work Email"
              type="email"
              required
              placeholder="rohan@aetherlabs.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
            />
            <GlassInput
              label="Password"
              type="password"
              required
              minLength={6}
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <GlassInput
                label="Company Name"
                placeholder="AetherLabs Tech"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
              <GlassInput
                label="Referral Code (Optional)"
                placeholder="AETHER-..."
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value)}
              />
            </div>
            <Button type="submit" variant="primary" size="lg" loading={busy} className="w-full">
              <UserPlus className="h-4 w-4" />
              Create Customer Account
            </Button>
          </form>
        )}

        {tab === 'otp' && (
          <div className="space-y-4">
            <form onSubmit={handleRequestOtp} className="space-y-3">
              <GlassInput
                label="10-Digit Mobile Number"
                required
                placeholder="9876501234"
                value={otpPhone}
                onChange={(e) => setOtpPhone(e.target.value)}
                leftIcon={<Phone className="h-4 w-4" />}
              />
              <Button type="submit" variant="brand" size="md" loading={busy} className="w-full">
                {otpSent ? 'Resend OTP' : 'Send Verification OTP'}
              </Button>
            </form>

            {otpSent && (
              <form
                onSubmit={handleVerifyOtp}
                className="space-y-3 border-t border-[var(--border-glass)] pt-4"
              >
                <GlassInput
                  label="6-Digit OTP Code"
                  required
                  placeholder="Enter 6-digit OTP (123456 in Demo Mode)"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  leftIcon={<KeyRound className="h-4 w-4" />}
                />
                <Button type="submit" variant="primary" size="lg" loading={busy} className="w-full">
                  Verify OTP &amp; Sign In
                </Button>
              </form>
            )}
          </div>
        )}

        {tab === 'recovery' && (
          <form onSubmit={handleRecovery} className="space-y-4">
            <GlassInput
              label="Account Email"
              type="email"
              required
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
            />
            <Button type="submit" variant="brand" size="lg" loading={busy} className="w-full">
              Send Password Recovery Link
            </Button>
          </form>
        )}

        {/* Instant Local Demo Access when Supabase isn't configured */}
        {!isSupabaseLive && (
          <div className="border-t border-[var(--border-glass)] pt-4 space-y-3">
            <div className="flex items-start gap-2.5 rounded-xl border border-violet-500/30 bg-violet-500/10 p-3 text-xs text-[var(--text-secondary)]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
              <span>
                <strong>Local Demo Mode:</strong> No Supabase URL/Anon Key detected in{' '}
                <code>.env.local</code>. You can sign in instantly with a local demo customer
                profile to inspect profile editing, saved office addresses, and reorder flows.
              </span>
            </div>
            <Button
              type="button"
              variant="glass"
              size="lg"
              onClick={handleDemoLogin}
              className="w-full"
            >
              <Sparkles className="h-4 w-4 text-orange-400" />
              Continue as Demo Customer (Rohan Sharma)
            </Button>
          </div>
        )}
      </GlassCard>
    </PageTransition>
  )
}
