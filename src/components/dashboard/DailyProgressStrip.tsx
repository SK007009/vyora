import { CheckCircle2, Clock, Flame } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import type { DailyProgressMetrics } from '@/features/dashboard/selectors'

interface DailyProgressStripProps {
  metrics: DailyProgressMetrics
  isLoading: boolean
}

export function DailyProgressStrip({
  metrics,
  isLoading,
}: DailyProgressStripProps) {
  if (isLoading) {
    return (
      <div
        className="grid gap-3 sm:grid-cols-3"
        aria-busy="true"
        aria-label="Loading daily progress"
      >
        {[0, 1, 2].map((i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <Skeleton className="h-12 w-full rounded-lg" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  const stats = [
    {
      label: 'Tasks Completed Today',
      value: String(metrics.tasksCompletedToday),
      icon: CheckCircle2,
      accentClass: 'text-[var(--accent-primary-text)] bg-[var(--accent-primary)]/12',
    },
    {
      label: 'Habits Today',
      value: `${metrics.habitsCompletedToday} / ${metrics.habitsScheduledToday}`,
      icon: Flame,
      accentClass: 'text-[var(--accent-success-text)] bg-[var(--accent-success)]/12',
    },
    {
      label: 'Time Blocked Today',
      value: metrics.totalBlockedHoursLabel,
      icon: Clock,
      accentClass: 'text-[var(--accent-primary-text)] bg-[var(--accent-primary)]/12',
    },
  ] as const

  return (
    <section
      aria-label="Daily progress strip"
      className="grid gap-3 sm:grid-cols-3"
    >
      {stats.map((stat) => {
        const Icon = stat.icon
        return (
          <Card key={stat.label}>
            <CardContent className="flex items-center justify-between gap-3 p-4">
              <div className="space-y-0.5">
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  {stat.label}
                </p>
                <p className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                  {stat.value}
                </p>
              </div>
              <span
                aria-hidden="true"
                className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${stat.accentClass}`}
              >
                <Icon className="h-5 w-5" />
              </span>
            </CardContent>
          </Card>
        )
      })}
    </section>
  )
}
