import type { HTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide transition-colors border',
  {
    variants: {
      variant: {
        default:
          'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border)]',
        accent:
          'bg-[var(--bg-coral)] text-[var(--primary)] border-[var(--primary)]/30',
        brand:
          'bg-[var(--bg-peach)] text-[var(--text-primary)] border-[var(--secondary)]/45',
        info:
          'bg-[var(--bg-yellow)] text-[var(--text-primary)] border-[var(--secondary)]/45',
        success:
          'bg-[var(--bg-mint)] text-[var(--success)] border-[var(--success)]/30',
        warning:
          'bg-[var(--bg-yellow)] text-[var(--text-primary)] border-[var(--secondary)]/45',
        danger:
          'bg-[var(--bg-coral)] text-[var(--primary)] border-[var(--primary)]/35',
        veg:
          'bg-[var(--bg-mint)] text-[var(--success)] border-[var(--success)]/30',
        nonveg:
          'bg-[var(--bg-coral)] text-[var(--primary)] border-[var(--primary)]/30',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {(variant === 'veg' || variant === 'nonveg') && (
        <img
          src={variant === 'veg' ? '/images/icons/veg-leaf.png' : '/images/icons/nonveg-drumstick.png'}
          alt=""
          aria-hidden="true"
          className="h-3.5 w-3.5 object-contain shrink-0"
        />
      )}
      {children}
    </span>
  )
}
