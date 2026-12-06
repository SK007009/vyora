import { Archive, ArchiveRestore, Check, Flame, Pencil } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDayHeader } from '@/features/agenda/layout'
import {
  calculate30DayConsistency,
  calculateHabitStreak,
  canToggleHabitDate,
  ISO_WEEKDAY_LABELS,
  isHabitScheduledOnDate,
  type Habit,
} from '@/features/habits/streak'
import { cn } from '@/lib/utils'

interface HabitRowProps {
  habit: Habit
  rollingDays: readonly string[]
  completedDates: ReadonlySet<string>
  todayYmd: string
  timeZone: string
  onToggleDate: (habitId: string, ymd: string, currentlyCompleted: boolean) => void
  onEdit: (habit: Habit) => void
  onArchiveToggle: (habit: Habit) => void
  isArchiving: boolean
}

function formatCadenceLabel(habit: Habit): string {
  if (habit.frequency_type === 'daily') return 'Daily'
  return habit.scheduled_days
    .slice()
    .sort((a, b) => a - b)
    .map((d) => ISO_WEEKDAY_LABELS[d]?.full.slice(0, 3) ?? '')
    .filter(Boolean)
    .join(' · ')
}

export function HabitRow({
  habit,
  rollingDays,
  completedDates,
  todayYmd,
  timeZone,
  onToggleDate,
  onEdit,
  onArchiveToggle,
  isArchiving,
}: HabitRowProps) {
  const streak = calculateHabitStreak({
    habit,
    completedDates,
    todayYmd,
    timeZone,
  })
  const consistency = calculate30DayConsistency({
    habit,
    completedDates,
    todayYmd,
    timeZone,
  })

  return (
    <article
      className={cn(
        'rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-colors',
        habit.archived && 'opacity-65',
      )}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Title, cadence, streak & 30d consistency */}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-base font-semibold text-[var(--text-primary)]">
              {habit.title}
            </h3>
            {habit.archived && <Badge variant="outline">Archived</Badge>}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="text-[var(--text-muted)]">
              {formatCadenceLabel(habit)}
            </Badge>

            <Badge
              variant="secondary"
              className="gap-1"
              title="Active consecutive scheduled days"
            >
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              {streak}d streak
            </Badge>

            <Badge
              variant="default"
              title={`${consistency.completedScheduled} of ${consistency.totalScheduled} scheduled days in the last 30 days`}
            >
              {consistency.percentage}% · 30d
            </Badge>
          </div>
        </div>

        {/* Right: 7-day rolling check-off strip + actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
          <div
            role="group"
            aria-label={`7-day completion log for ${habit.title}`}
            className="grid grid-cols-7 gap-1.5 sm:gap-2"
          >
            {rollingDays.map((ymd) => {
              const { weekday, dateLabel } = formatDayHeader(ymd, timeZone)
              const dayNumber = dateLabel.split(' ')[1] ?? dateLabel
              const isToday = ymd === todayYmd
              const isCompleted = completedDates.has(ymd)
              const isScheduled = isHabitScheduledOnDate(habit, ymd, timeZone)
              const canToggle =
                !habit.archived && canToggleHabitDate(ymd, todayYmd, timeZone)

              return (
                <div key={ymd} className="flex flex-col items-center gap-1">
                  <span
                    className={cn(
                      'text-[10px] font-medium',
                      isToday
                        ? 'text-[var(--accent-primary-text)]'
                        : 'text-[var(--text-muted)]',
                    )}
                  >
                    {weekday.slice(0, 2)}
                  </span>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isCompleted}
                    disabled={!canToggle}
                    aria-label={`${habit.title} on ${dateLabel}${isScheduled ? '' : ' (rest day)'}`}
                    onClick={() => onToggleDate(habit.id, ymd, isCompleted)}
                    className={cn(
                      'flex h-8 w-8 sm:h-9 sm:w-9 flex-col items-center justify-center rounded-lg border-2 text-[11px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)] disabled:cursor-not-allowed disabled:opacity-40',
                      isCompleted
                        ? 'border-[var(--accent-success)] bg-[var(--accent-success)] text-white shadow-sm hover:border-[var(--accent-success-hover)] hover:bg-[var(--accent-success-hover)]'
                        : isScheduled
                          ? 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent-success)] hover:bg-[var(--accent-success)]/12 hover:text-[var(--text-primary)]'
                          : 'border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 text-[var(--text-muted)] hover:border-[var(--border-strong)]',
                    )}
                  >
                    {isCompleted ? (
                      <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                    ) : (
                      <span>{dayNumber}</span>
                    )}
                  </button>
                </div>
              )
            })}
          </div>

          <div className="flex items-center gap-1 border-l border-[var(--border-subtle)] pl-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onEdit(habit)}
              aria-label={`Edit habit "${habit.title}"`}
              className="h-8 w-8"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={isArchiving}
              onClick={() => onArchiveToggle(habit)}
              aria-label={
                habit.archived
                  ? `Restore habit "${habit.title}"`
                  : `Archive habit "${habit.title}"`
              }
              className="h-8 w-8"
            >
              {habit.archived ? (
                <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </article>
  )
}
