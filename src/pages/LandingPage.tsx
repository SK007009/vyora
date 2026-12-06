import { Suspense, lazy } from 'react'
import { Skeleton } from '@/components/ui/skeleton'

const RotundaExperience = lazy(
  () => import('@/features/rotunda/RotundaExperience'),
)

function RotundaLoadingFallback() {
  return (
    <div
      aria-label="Loading VYORA 3D showcase"
      className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-[var(--bg-canvas)] px-6 text-[var(--text-primary)]"
    >
      <div className="flex items-center gap-3">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-bold text-[var(--accent-primary)]">
          V
        </span>
        <span className="text-lg font-semibold tracking-wider">VYORA</span>
      </div>
      <Skeleton className="h-2 w-48 rounded-full" />
      <p className="text-xs text-[var(--text-muted)]">
        Preparing interactive showcase…
      </p>
    </div>
  )
}

export function LandingPage() {
  return (
    <Suspense fallback={<RotundaLoadingFallback />}>
      <RotundaExperience />
    </Suspense>
  )
}
