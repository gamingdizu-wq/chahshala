import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface GlassInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  leftIcon?: ReactNode
  rightElement?: ReactNode
}

export const GlassInput = forwardRef<HTMLInputElement, GlassInputProps>(
  ({ className, label, error, leftIcon, rightElement, id, ...props }, ref) => {
    const inputId = id ?? (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="pointer-events-none absolute left-3.5 text-[var(--text-muted)]">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={Boolean(error)}
            className={cn(
              'h-11 w-full rounded-xl glass-surface px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all',
              'focus:border-violet-400/60 focus:ring-2 focus:ring-violet-500/20 focus:outline-none',
              leftIcon && 'pl-10',
              rightElement && 'pr-11',
              error && 'border-rose-500/60 focus:ring-rose-500/25',
              className,
            )}
            {...props}
          />
          {rightElement && <div className="absolute right-2">{rightElement}</div>}
        </div>
        {error && (
          <p className="text-xs font-medium text-rose-500" role="alert">
            {error}
          </p>
        )}
      </div>
    )
  },
)

GlassInput.displayName = 'GlassInput'
