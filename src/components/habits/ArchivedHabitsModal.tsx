import { useEffect } from 'react'
import { Archive, ArchiveRestore, Loader2, RefreshCw, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ISO_WEEKDAY_LABELS, type Habit } from '@/features/habits/streak'

interface ArchivedHabitsModalProps {
  open: boolean
  archivedHabits: readonly Habit[]
  isLoading: boolean
  isError: boolean
  errorMessage: string | null
  restoringHabitId: string | null
  restoreErrorMessage: string | null
  onClose: () => void
  onRestore: (habitId: string) => Promise<void>
  onRetry: () => void
}

function formatCadenceSummary(habit: Habit): string {
  if (habit.frequency_type === 'daily') return 'Daily'
  return habit.scheduled_days
    .slice()
    .sort((a, b) => a - b)
    .map((d) => ISO_WEEKDAY_LABELS[d]?.full.slice(0, 3) ?? '')
    .filter(Boolean)
    .join(' · ')
}

export function ArchivedHabitsModal({
  open,
  archivedHabits,
  isLoading,
  isError,
  errorMessage,
  restoringHabitId,
  restoreErrorMessage,
  onClose,
  onRestore,
  onRetry,
}: ArchivedHabitsModalProps) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !restoringHabitId) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, restoringHabitId, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--backdrop-scrim)] p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="archived-habits-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !restoringHabitId) {
          onClose()
        }
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-2.5">
            <h2 id="archived-habits-modal-title" className="text-lg font-semibold">
              Archived Habits
            </h2>
            {!isLoading && !isError && (
              <Badge variant="outline">{archivedHabits.length}</Badge>
            )}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            disabled={Boolean(restoringHabitId)}
            aria-label="Close archived habits"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="mt-4 space-y-3">
          {restoreErrorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-[var(--accent-danger)]/40 bg-[var(--accent-danger)]/10 px-3 py-2 text-xs text-[var(--accent-danger-text)]"
            >
              {restoreErrorMessage}
            </div>
          )}

          {isLoading ? (
            <div className="space-y-2.5" aria-busy="true" aria-label="Loading archived habits">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : isError ? (
            <div className="space-y-3 rounded-xl border border-[var(--accent-danger)]/35 bg-[var(--accent-danger)]/10 p-4 text-xs text-[var(--accent-danger-text)]">
              <p>{errorMessage ?? 'Unable to load archived habits.'}</p>
              <Button type="button" size="sm" variant="outline" onClick={onRetry}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          ) : archivedHabits.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-6 py-10 text-center">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]">
                <Archive className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Your archive is empty
                </h3>
                <p className="max-w-xs text-xs text-[var(--text-muted)]">
                  Archived habits appear here with their history preserved and can be restored anytime.
                </p>
              </div>
            </div>
          ) : (
            <ul className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
              {archivedHabits.map((habit) => {
                const isRestoring = restoringHabitId === habit.id
                return (
                  <li
                    key={habit.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {habit.title}
                      </p>
                      <Badge variant="outline" className="text-[11px] text-[var(--text-muted)]">
                        {formatCadenceSummary(habit)}
                      </Badge>
                    </div>

                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={Boolean(restoringHabitId)}
                      onClick={() => void onRestore(habit.id)}
                      aria-label={`Restore habit "${habit.title}"`}
                    >
                      {isRestoring ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Restore
                    </Button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
