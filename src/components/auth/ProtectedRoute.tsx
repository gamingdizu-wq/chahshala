import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import type { UserRole } from '@/types/auth'
import { GlassCard } from '@/components/ui/glass-card'
import { Button } from '@/components/ui/button'
import { Link } from 'react-router-dom'

export interface ProtectedRouteProps {
  children: ReactNode
  requiredRoles?: UserRole[]
}

export function ProtectedRoute({ children, requiredRoles }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, hasRole } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <GlassCard className="mx-auto max-w-md py-12 text-center text-sm text-[var(--text-muted)]">
        Verifying your session...
      </GlassCard>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to={`/auth?next=${encodeURIComponent(location.pathname)}`} replace />
  }

  if (requiredRoles && !hasRole(requiredRoles)) {
    return (
      <GlassCard className="mx-auto max-w-lg py-10 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400 border border-rose-500/30">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="font-display text-xl font-bold">Access Restricted</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Your current account does not have permission to view this workspace.
        </p>
        <Button asChild variant="glass">
          <Link to="/">Return to Storefront</Link>
        </Button>
      </GlassCard>
    )
  }

  return <>{children}</>
}
