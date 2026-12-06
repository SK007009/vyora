import { Link } from 'react-router-dom'
import { ArrowRight, Check, Flame, RefreshCw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import type { TodayHabitItem } from '@/features/dashboard/selectors'
import { cn } from '@/lib/utils'

interface TodaysHabitsPanelProps {
  items: readonly TodayHabitItem[]
  isLoading: boolean
  isError: boolean
  errorMessage: string | null
  onToggleHabitToday: (habitId: string, currentlyCompleted: boolean) => void
  onRetry: () => void
}

export function TodaysHabitsPanel({
  items,
  isLoading,
  isError,
  errorMessage,
  onToggleHabitToday,
  onRetry,
}: TodaysHabitsPanelProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pb-4">
        <div>
          <CardTitle className="text-base">Today&apos;s Habits</CardTitle>
          <CardDescription>Scheduled for today</CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm" className="h-8 px-2.5 text-xs">
          <Link to="/app/habits">
            Manage
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="space-y-2.5" aria-busy="true" aria-label="Loading today's habits">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        ) : isError ? (
          <div className="space-y-3 rounded-xl border border-[var(--accent-danger)]/35 bg-[var(--accent-danger)]/10 p-4 text-xs text-[var(--accent-danger-text)]">
            <p>{errorMessage ?? 'Unable to load today’s habits.'}</p>
            <Button type="button" size="sm" variant="outline" onClick={onRetry}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-5 py-8 text-center">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--accent-success)]">
              <Flame className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-medium">No habits scheduled today</p>
              <p className="text-xs text-[var(--text-muted)]">
                Create daily or weekday habits to track your streaks here.
              </p>
            </div>
            <Button asChild size="sm" variant="secondary">
              <Link to="/app/habits">Configure Habits</Link>
            </Button>
          </div>
        ) : (
          <ul className="space-y-2">
            {items.map(({ habit, completedToday, streak }) => (
              <li
                key={habit.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 transition-colors hover:border-[var(--border-strong)]"
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={completedToday}
                  aria-label={
                    completedToday
                      ? `Uncheck "${habit.title}" for today`
                      : `Complete "${habit.title}" for today`
                  }
                  onClick={() => onToggleHabitToday(habit.id, completedToday)}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                >
                  <span
                    className={cn(
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition-all',
                      completedToday
                        ? 'border-[var(--accent-success)] bg-[var(--accent-success)] text-white shadow-sm'
                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--accent-success)] hover:bg-[var(--accent-success)]/12',
                    )}
                  >
                    {completedToday && (
                      <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                    )}
                  </span>

                  <span
                    className={cn(
                      'truncate text-sm font-medium',
                      completedToday
                        ? 'text-[var(--text-muted)] line-through'
                        : 'text-[var(--text-primary)]',
                    )}
                  >
                    {habit.title}
                  </span>
                </button>

                <Badge variant="secondary" className="shrink-0 gap-1">
                  <Flame className="h-3 w-3" aria-hidden="true" />
                  {streak}d
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
