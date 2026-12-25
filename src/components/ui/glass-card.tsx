import { forwardRef, type HTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const glassCardVariants = cva(
  'rounded-[var(--radius-card)] transition-all duration-300 text-[var(--text-primary)]',
  {
    variants: {
      variant: {
        default: 'glass-surface',
        elevated: 'glass-surface-strong',
        interactive:
          'glass-surface hover:-translate-y-1 hover:border-[var(--primary)]/40 hover:shadow-[var(--shadow)] cursor-pointer',
        accent:
          'glass-surface-strong border-[var(--primary)]/35 shadow-[var(--shadow-glow-accent)]',
        subtle:
          'bg-[var(--bg-subtle)] backdrop-blur-md border border-[var(--border-glass)]',
      },
      padding: {
        none: 'p-0',
        sm: 'p-4',
        md: 'p-5 sm:p-6',
        lg: 'p-6 sm:p-8',
      },
    },
    defaultVariants: {
      variant: 'default',
      padding: 'md',
    },
  },
)

export interface GlassCardProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof glassCardVariants> {
  glowBorder?: boolean
}

/**
 * Frosted 3D glassmorphism container supporting dark/light themes and glowing gradient borders.
 */
export const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(
  ({ className, variant, padding, glowBorder = false, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          glassCardVariants({ variant, padding }),
          glowBorder && 'glass-border-glow',
          className,
        )}
        {...props}
      >
        {children}
      </div>
    )
  },
)

GlassCard.displayName = 'GlassCard'
