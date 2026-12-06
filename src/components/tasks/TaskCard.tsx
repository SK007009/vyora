import { Calendar, Check, Clock, Pencil, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  formatDueDateDisplay,
  isTaskOverdue,
  type Category,
  type Task,
  type TaskPriority,
} from '@/features/tasks/taskUtils'
import { cn } from '@/lib/utils'

interface TaskCardProps {
  task: Task
  category?: Category
  scheduledBlockCount: number
  todayYmd: string
  onToggleStatus: (task: Task) => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
}

const PRIORITY_STYLES: Record<TaskPriority, { label: string; className: string }> = {
  high: {
    label: 'High',
    className:
      'border-[var(--accent-now)]/35 bg-[var(--accent-now)]/10 text-[var(--accent-now-text)]',
  },
  medium: {
    label: 'Medium',
    className:
      'border-[var(--accent-warning)]/35 bg-[var(--accent-warning)]/10 text-[var(--accent-warning-text)]',
  },
  low: {
    label: 'Low',
    className:
      'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]',
  },
}

export function TaskCard({
  task,
  category,
  scheduledBlockCount,
  todayYmd,
  onToggleStatus,
  onEdit,
  onDelete,
}: TaskCardProps) {
  const isDone = task.status === 'done'
  const overdue = isTaskOverdue(task, todayYmd)
  const priorityMeta = PRIORITY_STYLES[task.priority]

  return (
    <article
      className={cn(
        'group flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--border-strong)]',
        isDone && 'opacity-75',
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={isDone}
        aria-label={isDone ? `Mark "${task.title}" as active` : `Mark "${task.title}" as completed`}
        onClick={() => onToggleStatus(task)}
        className={cn(
          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)]',
          isDone
            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white shadow-sm hover:border-[var(--accent-primary-hover)] hover:bg-[var(--accent-primary-hover)]'
            : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/12 hover:ring-2 hover:ring-[var(--accent-primary)]/25',
        )}
      >
        {isDone && <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />}
      </button>

      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-1">
            <h3
              className={cn(
                'break-words text-sm font-semibold leading-snug sm:text-base',
                isDone
                  ? 'text-[var(--text-muted)] line-through'
                  : 'text-[var(--text-primary)]',
              )}
            >
              {task.title}
            </h3>
            {task.description && (
              <p className="line-clamp-2 break-words text-xs text-[var(--text-muted)] sm:text-sm">
                {task.description}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onEdit(task)}
              aria-label={`Edit task "${task.title}"`}
              className="h-8 w-8"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onDelete(task)}
              aria-label={`Delete task "${task.title}"`}
              className="h-8 w-8 hover:text-[var(--accent-danger-text)]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className={priorityMeta.className}>
            {priorityMeta.label}
          </Badge>

          {category && (
            <Badge variant="outline" className="gap-1.5 text-[var(--text-primary)]">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: category.color }}
              />
              {category.name}
            </Badge>
          )}

          {task.due_date && (
            <Badge
              variant="outline"
              className={cn(
                'gap-1',
                overdue
                  ? 'border-[var(--accent-warning)]/45 bg-[var(--accent-warning)]/12 text-[var(--accent-warning-text)]'
                  : 'text-[var(--text-secondary)]',
              )}
            >
              <Calendar className="h-3 w-3" aria-hidden="true" />
              {overdue ? `Overdue · ${formatDueDateDisplay(task.due_date)}` : formatDueDateDisplay(task.due_date)}
            </Badge>
          )}

          {scheduledBlockCount > 0 && (
            <Badge variant="secondary" className="gap-1">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {scheduledBlockCount === 1
                ? '1 block scheduled'
                : `${scheduledBlockCount} blocks scheduled`}
            </Badge>
          )}
        </div>
      </div>
    </article>
  )
}
