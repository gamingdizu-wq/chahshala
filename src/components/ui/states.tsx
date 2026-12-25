import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, Inbox, Moon, RefreshCw, Sun } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTheme } from '@/lib/theme-context'
import { Button } from './button'
import { GlassCard } from './glass-card'

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'skeleton-shimmer rounded-xl bg-slate-300/45 dark:bg-white/8 border border-[var(--border-glass)]',
        className,
      )}
    />
  )
}

export function ProductCardSkeleton() {
  return (
    <GlassCard className="space-y-4">
      <Skeleton className="h-40 w-full rounded-xl" />
      <div className="space-y-2">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-2/3" />
      </div>
      <div className="flex items-center justify-between pt-2">
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-9 w-24 rounded-xl" />
      </div>
    </GlassCard>
  )
}

export interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
  className?: string
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <GlassCard className={cn('flex flex-col items-center justify-center text-center py-12', className)}>
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-500 dark:text-violet-300 border border-violet-500/25">
        {icon ?? <Inbox className="h-7 w-7" />}
      </div>
      <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[var(--text-muted)]">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} variant="brand" size="sm" className="mt-5">
          {actionLabel}
        </Button>
      )}
    </GlassCard>
  )
}

export interface ErrorStateProps {
  title?: string
  message: string
  onRetry?: () => void
  className?: string
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <GlassCard
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center text-center py-10 border-rose-500/35',
        className,
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-500 border border-rose-500/30">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[var(--text-muted)]">{message}</p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" size="sm" className="mt-4">
          <RefreshCw className="h-3.5 w-3.5" />
          Try again
        </Button>
      )}
    </GlassCard>
  )
}

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <Button
      type="button"
      variant="glass"
      size="icon"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={className}
    >
      {isDark ? (
        <Sun className="h-4.5 w-4.5 text-amber-400" />
      ) : (
        <Moon className="h-4.5 w-4.5 text-violet-600" />
      )}
    </Button>
  )
}

export function PageTransition({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
