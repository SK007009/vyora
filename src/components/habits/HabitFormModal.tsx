import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  ALL_ISO_WEEKDAYS,
  ISO_WEEKDAY_LABELS,
  validateHabitFields,
  type Habit,
  type HabitFrequencyType,
} from '@/features/habits/streak'

interface HabitFormModalProps {
  open: boolean
  habit: Habit | null
  isSubmitting: boolean
  errorMessage: string | null
  onClose: () => void
  onSubmit: (values: {
    title: string
    frequencyType: HabitFrequencyType
    scheduledDays: number[]
  }) => Promise<void>
}

export function HabitFormModal({
  open,
  habit,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: HabitFormModalProps) {
  const [title, setTitle] = useState('')
  const [frequencyType, setFrequencyType] = useState<HabitFrequencyType>('daily')
  const [scheduledDays, setScheduledDays] = useState<number[]>([1, 2, 3, 4, 5])
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setTitle(habit?.title ?? '')
    setFrequencyType(habit?.frequency_type ?? 'daily')
    setScheduledDays(
      habit?.frequency_type === 'weekdays'
        ? [...habit.scheduled_days]
        : [1, 2, 3, 4, 5],
    )
    setValidationError(null)
  }, [open, habit])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, isSubmitting, onClose])

  if (!open) return null

  const toggleWeekday = (isoDay: number) => {
    setScheduledDays((prev) =>
      prev.includes(isoDay)
        ? prev.filter((d) => d !== isoDay)
        : [...prev, isoDay].sort((a, b) => a - b),
    )
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setValidationError(null)

    try {
      const validated = validateHabitFields({
        title,
        frequencyType,
        scheduledDays:
          frequencyType === 'daily' ? [...ALL_ISO_WEEKDAYS] : scheduledDays,
      })
      await onSubmit({
        title: validated.title,
        frequencyType: validated.frequency_type,
        scheduledDays: validated.scheduled_days,
      })
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : 'Please check your habit details.',
      )
    }
  }

  const displayError = validationError ?? errorMessage

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--backdrop-scrim)] p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose()
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <h2 id="habit-modal-title" className="text-lg font-semibold">
            {habit ? 'Edit Habit' : 'New Habit'}
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close habit dialog"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="habit-title-input"
                className="block text-xs font-medium text-[var(--text-muted)]"
              >
                Habit Name
              </label>
              <span className="text-[11px] text-[var(--text-muted)]">
                {title.trim().length}/100
              </span>
            </div>
            <Input
              id="habit-title-input"
              type="text"
              required
              autoFocus
              maxLength={100}
              placeholder="e.g., 20-minute morning walk"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <fieldset className="space-y-2">
            <legend className="text-xs font-medium text-[var(--text-muted)]">
              Cadence
            </legend>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  ['daily', 'Every Day'],
                  ['weekdays', 'Specific Weekdays'],
                ] as const
              ).map(([value, label]) => {
                const active = frequencyType === value
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFrequencyType(value)}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/20 text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </fieldset>

          {frequencyType === 'weekdays' && (
            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-[var(--text-muted)]">
                Scheduled Days
              </legend>
              <div className="grid grid-cols-7 gap-1.5">
                {ALL_ISO_WEEKDAYS.map((isoDay) => {
                  const selected = scheduledDays.includes(isoDay)
                  const info = ISO_WEEKDAY_LABELS[isoDay]
                  return (
                    <button
                      key={isoDay}
                      type="button"
                      aria-label={info.full}
                      aria-pressed={selected}
                      onClick={() => toggleWeekday(isoDay)}
                      className={`flex h-9 items-center justify-center rounded-lg border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                        selected
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary-text)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {info.short}
                    </button>
                  )
                })}
              </div>
            </fieldset>
          )}

          {displayError && (
            <div
              role="alert"
              className="rounded-lg border border-[var(--accent-danger)]/40 bg-[var(--accent-danger)]/10 px-3 py-2 text-xs text-[var(--accent-danger-text)]"
            >
              {displayError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {habit ? 'Save Changes' : 'Create Habit'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
