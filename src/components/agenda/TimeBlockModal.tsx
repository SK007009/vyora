import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, Trash2, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  formatMinuteOfDay,
  MAX_DAY_END_MINUTE,
  MIN_BLOCK_MINUTES,
  normalizeBlockMinutes,
} from '@/features/agenda/layout'
import { isValidYmdDate } from '@/features/tasks/taskUtils'
import type { BlockEditorState } from '@/store/uiStore'

interface TimeBlockModalProps {
  editor: BlockEditorState | null
  isSubmitting: boolean
  isDeleting: boolean
  errorMessage: string | null
  onClose: () => void
  onSubmit: (values: {
    title: string
    ymd: string
    startMinute: number
    endMinute: number
  }) => Promise<void>
  onDelete: (blockId: string) => Promise<void>
}

const DURATION_PRESETS = [15, 30, 45, 60, 90, 120] as const

const START_TIME_OPTIONS = Array.from({ length: 95 }, (_, idx) => idx * 15) // 00:00 .. 23:30

export function TimeBlockModal({
  editor,
  isSubmitting,
  isDeleting,
  errorMessage,
  onClose,
  onSubmit,
  onDelete,
}: TimeBlockModalProps) {
  const [title, setTitle] = useState('')
  const [ymd, setYmd] = useState('')
  const [startMinute, setStartMinute] = useState(540)
  const [durationMinutes, setDurationMinutes] = useState(30)
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    if (!editor?.open) return
    setTitle(editor.title)
    setYmd(editor.ymd)
    const normalized = normalizeBlockMinutes({
      startMinute: editor.startMinute,
      endMinute: editor.endMinute,
      mode: 'create',
    })
    setStartMinute(normalized.startMinute)
    setDurationMinutes(
      Math.max(MIN_BLOCK_MINUTES, normalized.endMinute - normalized.startMinute),
    )
    setValidationError(null)
  }, [editor])

  useEffect(() => {
    if (!editor?.open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting && !isDeleting) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [editor, isSubmitting, isDeleting, onClose])

  if (!editor?.open) return null

  const clampedEndMinute = Math.min(
    MAX_DAY_END_MINUTE,
    startMinute + Math.max(MIN_BLOCK_MINUTES, durationMinutes),
  )

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setValidationError(null)

    const trimmedTitle = title.trim()
    if (trimmedTitle.length < 1 || trimmedTitle.length > 200) {
      setValidationError('Block title must be between 1 and 200 characters.')
      return
    }
    if (!isValidYmdDate(ymd)) {
      setValidationError('Please select a valid local calendar date.')
      return
    }

    const normalized = normalizeBlockMinutes({
      startMinute,
      endMinute: startMinute + durationMinutes,
      mode: 'resize',
    })

    await onSubmit({
      title: trimmedTitle,
      ymd,
      startMinute: normalized.startMinute,
      endMinute: normalized.endMinute,
    })
  }

  const displayError = validationError ?? errorMessage
  const busy = isSubmitting || isDeleting

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--backdrop-scrim)] p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="time-block-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div className="w-full max-w-md rounded-t-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-2">
            <h2 id="time-block-modal-title" className="text-lg font-semibold">
              {editor.mode === 'edit' ? 'Edit Time Block' : 'Schedule Time Block'}
            </h2>
            {editor.taskId && <Badge variant="secondary">Linked Task</Badge>}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            disabled={busy}
            aria-label="Close time block editor"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="block-title-input"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              Title
            </label>
            <Input
              id="block-title-input"
              type="text"
              required
              autoFocus
              maxLength={200}
              placeholder="e.g., Deep work sprint"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="block-date-input"
                className="block text-xs font-medium text-[var(--text-muted)]"
              >
                Date
              </label>
              <Input
                id="block-date-input"
                type="date"
                required
                value={ymd}
                onChange={(e) => setYmd(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="block-start-select"
                className="block text-xs font-medium text-[var(--text-muted)]"
              >
                Start Time
              </label>
              <select
                id="block-start-select"
                value={startMinute}
                onChange={(e) => setStartMinute(Number(e.target.value))}
                className="flex h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              >
                {START_TIME_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {formatMinuteOfDay(m)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Duration
              </span>
              <span className="text-xs text-[var(--accent-primary-text)]">
                Ends at {formatMinuteOfDay(clampedEndMinute)}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {DURATION_PRESETS.map((mins) => {
                const active = durationMinutes === mins
                return (
                  <button
                    key={mins}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDurationMinutes(mins)}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/20 text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {mins}m
                  </button>
                )
              })}
            </div>
            {startMinute + durationMinutes > MAX_DAY_END_MINUTE && (
              <p className="text-[11px] text-[var(--accent-warning-text)]">
                Clamped to 23:59 local time (blocks cannot cross midnight in v1).
              </p>
            )}
          </div>

          {displayError && (
            <div
              role="alert"
              className="rounded-lg border border-[var(--accent-danger)]/40 bg-[var(--accent-danger)]/10 px-3 py-2 text-xs text-[var(--accent-danger-text)]"
            >
              {displayError}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-2">
            {editor.mode === 'edit' && editor.blockId ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => void onDelete(editor.blockId!)}
                disabled={busy}
              >
                {isDeleting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                )}
                Delete
              </Button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {isSubmitting && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                {editor.mode === 'edit' ? 'Save Block' : 'Create Block'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
