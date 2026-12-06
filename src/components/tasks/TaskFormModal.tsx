import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  validateTaskFields,
  type Category,
  type Task,
  type TaskPriority,
} from '@/features/tasks/taskUtils'

interface TaskFormModalProps {
  open: boolean
  task: Task | null
  categories: readonly Category[]
  isSubmitting: boolean
  submitError: string | null
  onClose: () => void
  onSubmit: (values: {
    title: string
    description: string
    priority: TaskPriority
    categoryId: string | null
    dueDate: string | null
  }) => Promise<void>
}

export function TaskFormModal({
  open,
  task,
  categories,
  isSubmitting,
  submitError,
  onClose,
  onSubmit,
}: TaskFormModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('medium')
  const [categoryId, setCategoryId] = useState<string>('')
  const [dueDate, setDueDate] = useState<string>('')
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setTitle(task?.title ?? '')
    setDescription(task?.description ?? '')
    setPriority(task?.priority ?? 'medium')
    setCategoryId(task?.category_id ?? '')
    setDueDate(task?.due_date ?? '')
    setValidationError(null)
  }, [open, task])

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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setValidationError(null)

    try {
      const validated = validateTaskFields({
        title,
        description,
        dueDate: dueDate || null,
      })

      await onSubmit({
        title: validated.title,
        description: validated.description,
        priority,
        categoryId: categoryId || null,
        dueDate: validated.due_date,
      })
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : 'Please check your task inputs.',
      )
    }
  }

  const displayError = validationError ?? submitError

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--backdrop-scrim)] p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose()
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
          <h2 id="task-modal-title" className="text-lg font-semibold">
            {task ? 'Edit Task' : 'New Task'}
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close task dialog"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="task-title-input"
                className="block text-xs font-medium text-[var(--text-muted)]"
              >
                Title
              </label>
              <span className="text-[11px] text-[var(--text-muted)]">
                {title.trim().length}/200
              </span>
            </div>
            <Input
              id="task-title-input"
              type="text"
              required
              autoFocus
              maxLength={200}
              placeholder="e.g., Finalize quarterly roadmap"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="task-description-input"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              Description (optional)
            </label>
            <textarea
              id="task-description-input"
              rows={3}
              placeholder="Add context, links, or next steps..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="task-priority-select"
                className="block text-xs font-medium text-[var(--text-muted)]"
              >
                Priority
              </label>
              <select
                id="task-priority-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="flex h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="task-category-select"
                className="block text-xs font-medium text-[var(--text-muted)]"
              >
                Category
              </label>
              <select
                id="task-category-select"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              >
                <option value="">Uncategorized</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="task-due-date-input"
                className="block text-xs font-medium text-[var(--text-muted)]"
              >
                Due Date (optional)
              </label>
              {dueDate && (
                <button
                  type="button"
                  onClick={() => setDueDate('')}
                  className="rounded text-xs text-[var(--accent-primary-text)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                >
                  Clear date
                </button>
              )}
            </div>
            <Input
              id="task-due-date-input"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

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
              {task ? 'Save Changes' : 'Create Task'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
