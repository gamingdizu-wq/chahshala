import { Link } from 'react-router-dom'
import { ArrowLeft, Layers } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { PageTransition } from '@/components/ui/states'

export interface WorkspacePlaceholderPageProps {
  title: string
  phase: string
  description: string
}

export function WorkspacePlaceholderPage({
  title,
  phase,
  description,
}: WorkspacePlaceholderPageProps) {
  return (
    <PageTransition>
      <GlassCard variant="elevated" glowBorder className="mx-auto max-w-2xl py-10 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 border border-violet-500/30 text-violet-400">
          <Layers className="h-7 w-7" />
        </div>
        <div className="flex justify-center">
          <Badge variant="brand">{phase}</Badge>
        </div>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">{title}</h1>
        <p className="mx-auto max-w-lg text-sm text-[var(--text-muted)] leading-relaxed">
          {description}
        </p>
        <div className="pt-2">
          <Button asChild variant="glass">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" />
              Back to Storefront
            </Link>
          </Button>
        </div>
      </GlassCard>
    </PageTransition>
  )
}
