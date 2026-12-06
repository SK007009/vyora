import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, Plus, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  CATEGORY_COLOR_PALETTE,
  validateCategoryFields,
  type Category,
} from '@/features/tasks/taskUtils'

interface CategoryManagerModalProps {
  open: boolean
  categories: readonly Category[]
  isCreating: boolean
  deletingCategoryId: string | null
  errorMessage: string | null
  onClose: () => void
  onCreateCategory: (input: { name: string; color: string }) => Promise<void>
  onDeleteCategory: (categoryId: string) => Promise<void>
}

export function CategoryManagerModal({
  open,
  categories,
  isCreating,
  deletingCategoryId,
  errorMessage,
  onClose,
  onCreateCategory,
  onDeleteCategory,
}: CategoryManagerModalProps) {
  const [name, setName] = useState('')
  const [color, setColor] = useState<string>(CATEGORY_COLOR_PALETTE[0])
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setName('')
    setColor(CATEGORY_COLOR_PALETTE[0])
    setValidationError(null)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isCreating && !deletingCategoryId) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, isCreating, deletingCategoryId, onClose])

  if (!open) return null

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setValidationError(null)

    try {
      const validated = validateCategoryFields({ name, color })
      await onCreateCategory(validated)
      setName('')
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : 'Unable to create category.',
      )
    }
  }

  const displayError = validationError ?? errorMessage

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--backdrop-scrim)] p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isCreating && !deletingCategoryId) {
          onClose()
        }
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
          <h2 id="category-modal-title" className="text-lg font-semibold">
            Manage Categories
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close category manager"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="space-y-1.5">
            <label
              htmlFor="category-name-input"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              New Category Name
            </label>
            <div className="flex gap-2">
              <Input
                id="category-name-input"
                type="text"
                maxLength={40}
                placeholder="e.g., Deep Work, Health"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Button type="submit" disabled={isCreating}>
                {isCreating ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4" aria-hidden="true" />
                )}
                Add
              </Button>
            </div>
          </div>

          <fieldset className="space-y-1.5">
            <legend className="text-xs font-medium text-[var(--text-muted)]">
              Accent Color
            </legend>
            <div className="flex items-center gap-2">
              {CATEGORY_COLOR_PALETTE.map((swatch) => {
                const selected = color === swatch
                return (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`Select color ${swatch}`}
                    aria-pressed={selected}
                    onClick={() => setColor(swatch)}
                    className={`h-7 w-7 rounded-full border-2 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                      selected
                        ? 'scale-110 border-[var(--text-primary)]'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: swatch }}
                  />
                )
              })}
            </div>
          </fieldset>

          {displayError && (
            <div
              role="alert"
              className="rounded-lg border border-[var(--accent-danger)]/40 bg-[var(--accent-danger)]/10 px-3 py-2 text-xs text-[var(--accent-danger-text)]"
            >
              {displayError}
            </div>
          )}
        </form>

        <div className="mt-5 space-y-2 border-t border-[var(--border-subtle)] pt-4">
          <p className="text-xs text-[var(--text-muted)]">
            Deleting a category keeps your tasks and resets them to Uncategorized.
          </p>

          {categories.length === 0 ? (
            <p className="py-4 text-center text-xs text-[var(--text-muted)]">
              No categories yet. Add one above to organize your tasks.
            </p>
          ) : (
            <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {categories.map((cat) => {
                const isDeleting = deletingCategoryId === cat.id
                return (
                  <li
                    key={cat.id}
                    className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                  >
                    <span className="flex items-center gap-2 text-sm">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      {cat.name}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => void onDeleteCategory(cat.id)}
                      disabled={isDeleting}
                      aria-label={`Delete category "${cat.name}"`}
                      className="h-7 w-7 hover:text-[var(--accent-danger-text)]"
                    >
                      {isDeleting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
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
