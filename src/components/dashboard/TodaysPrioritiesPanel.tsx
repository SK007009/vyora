import { Link } from 'react-router-dom'
import { ArrowRight, Check, CheckSquare, RefreshCw } from 'lucide-react'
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
import type { PriorityTaskItem } from '@/features/dashboard/selectors'
import {
  formatDueDateDisplay,
  type Category,
  type Task,
} from '@/features/tasks/taskUtils'

interface TodaysPrioritiesPanelProps {
  items: readonly PriorityTaskItem[]
  totalCount: number
  categoriesById: ReadonlyMap<string, Category>
  isLoading: boolean
  isError: boolean
  errorMessage: string | null
  onToggleTask: (task: Task) => void
  onRetry: () => void
}

const REASON_BADGE: Record<
  PriorityTaskItem['reason'],
  { label: string; className: string }
> = {
  overdue: {
    label: 'Overdue',
    className:
      'border-[var(--accent-warning)]/40 bg-[var(--accent-warning)]/12 text-[var(--accent-warning-text)]',
  },
  due_today: {
    label: 'Due Today',
    className:
      'border-[var(--accent-primary)]/35 bg-[var(--accent-primary)]/12 text-[var(--accent-primary-text)]',
  },
  high_priority: {
    label: 'High Priority',
    className:
      'border-[var(--accent-now)]/35 bg-[var(--accent-now)]/10 text-[var(--accent-now-text)]',
  },
}

export function TodaysPrioritiesPanel({
  items,
  totalCount,
  categoriesById,
  isLoading,
  isError,
  errorMessage,
  onToggleTask,
  onRetry,
}: TodaysPrioritiesPanelProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pb-4">
        <div>
          <CardTitle className="text-base">Today&apos;s Priorities</CardTitle>
          <CardDescription>
            Top overdue, due today &amp; high-priority tasks
          </CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm" className="h-8 px-2.5 text-xs">
          <Link to="/app/tasks">
            View all{totalCount > 0 ? ` (${totalCount})` : ''}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="space-y-2.5" aria-busy="true" aria-label="Loading priorities">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14 w-full rounded-xl" />
            ))}
          </div>
        ) : isError ? (
          <div className="space-y-3 rounded-xl border border-[var(--accent-danger)]/35 bg-[var(--accent-danger)]/10 p-4 text-xs text-[var(--accent-danger-text)]">
            <p>{errorMessage ?? 'Unable to load priority tasks.'}</p>
            <Button type="button" size="sm" variant="outline" onClick={onRetry}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-5 py-8 text-center">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--accent-primary)]">
              <CheckSquare className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-medium">No urgent priorities</p>
              <p className="text-xs text-[var(--text-muted)]">
                Overdue, due-today, and high-priority tasks surface here automatically.
              </p>
            </div>
            <Button asChild size="sm" variant="secondary">
              <Link to="/app/tasks">Add or Review Tasks</Link>
            </Button>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {items.map(({ task, reason }) => {
              const isDone = task.status === 'done'
              const reasonMeta = REASON_BADGE[reason]
              const category = task.category_id
                ? categoriesById.get(task.category_id)
                : undefined

              return (
                <li
                  key={task.id}
                  className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-3 transition-colors hover:border-[var(--border-strong)]"
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isDone}
                    aria-label={`Mark "${task.title}" as completed`}
                    onClick={() => onToggleTask(task)}
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] transition-all hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/12 hover:ring-2 hover:ring-[var(--accent-primary)]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]"
                  >
                    {isDone && (
                      <Check className="h-3.5 w-3.5 stroke-[3] text-white" aria-hidden="true" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {task.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className={reasonMeta.className}>
                        {reasonMeta.label}
                      </Badge>
                      {category && (
                        <Badge variant="outline" className="gap-1.5">
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: category.color }}
                          />
                          {category.name}
                        </Badge>
                      )}
                      {task.due_date && reason === 'overdue' && (
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {formatDueDateDisplay(task.due_date)}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
