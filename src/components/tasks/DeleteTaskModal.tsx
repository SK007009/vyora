import { useEffect, useState } from 'react'
import { AlertTriangle, Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Task } from '@/features/tasks/taskUtils'

interface DeleteTaskModalProps {
  task: Task | null
  scheduledBlockCount: number
  isDeleting: boolean
  errorMessage: string | null
  onClose: () => void
  onConfirm: (deleteScheduledBlocks: boolean) => Promise<void>
}

export function DeleteTaskModal({
  task,
  scheduledBlockCount,
  isDeleting,
  errorMessage,
  onClose,
  onConfirm,
}: DeleteTaskModalProps) {
  const [deleteBlocksToo, setDeleteBlocksToo] = useState(false)

  useEffect(() => {
    if (task) {
      setDeleteBlocksToo(false)
    }
  }, [task])

  useEffect(() => {
    if (!task) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isDeleting) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [task, isDeleting, onClose])

  if (!task) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--backdrop-scrim)] p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-task-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) onClose()
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-danger)]/15 text-[var(--accent-danger-text)]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="delete-task-modal-title" className="text-base font-semibold">
                Delete Task
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                This action cannot be undone.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            disabled={isDeleting}
            aria-label="Cancel task deletion"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="mt-4 space-y-4">
          <p className="text-sm text-[var(--text-primary)]">
            Are you sure you want to delete{' '}
            <span className="font-semibold">&ldquo;{task.title}&rdquo;</span>?
          </p>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2.5">
            <p className="text-xs text-[var(--text-muted)]">
              {scheduledBlockCount > 0
                ? `This task currently has ${scheduledBlockCount} scheduled time block${scheduledBlockCount === 1 ? '' : 's'} on your agenda. By default, scheduled blocks are detached and kept on your calendar.`
                : 'Any linked time blocks are detached and kept on your agenda by default.'}
            </p>

            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={deleteBlocksToo}
                onChange={(e) => setDeleteBlocksToo(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--border-subtle)] bg-[var(--bg-surface)] accent-[var(--accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              />
              Also delete scheduled blocks
            </label>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-[var(--accent-danger)]/40 bg-[var(--accent-danger)]/10 px-3 py-2 text-xs text-[var(--accent-danger-text)]"
            >
              {errorMessage}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void onConfirm(deleteBlocksToo)}
              disabled={isDeleting}
            >
              {isDeleting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              Delete Task
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
