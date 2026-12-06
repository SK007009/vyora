import { CalendarPlus, GripVertical, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { Task } from '@/features/tasks/taskUtils'

interface TaskBacklogListProps {
  tasks: readonly Task[]
  isLoading: boolean
  isError: boolean
  draggable: boolean
  onScheduleTask: (task: Task) => void
  onRetry: () => void
}

function BacklogItems({
  tasks,
  isLoading,
  isError,
  draggable,
  onScheduleTask,
  onRetry,
}: TaskBacklogListProps) {
  if (isLoading) {
    return (
      <div className="space-y-2.5">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-14 w-full rounded-lg" />
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <div className="space-y-2 rounded-lg border border-[var(--accent-danger)]/35 bg-[var(--accent-danger)]/10 p-3 text-xs text-[var(--accent-danger-text)]">
        <p>Could not load unscheduled tasks.</p>
        <Button type="button" size="sm" variant="outline" onClick={onRetry}>
          Retry
        </Button>
      </div>
    )
  }

  if (tasks.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 p-4 text-center">
        <p className="text-xs font-medium text-[var(--text-primary)]">
          All active tasks scheduled
        </p>
        <p className="mt-1 text-[11px] text-[var(--text-muted)]">
          Unscheduled active tasks appear here for quick time-blocking.
        </p>
      </div>
    )
  }

  return (
    <ul className="space-y-2">
      {tasks.map((task) => (
        <li
          key={task.id}
          draggable={draggable}
          onDragStart={(e) => {
            if (!draggable) return
            e.dataTransfer.effectAllowed = 'copy'
            e.dataTransfer.setData(
              'application/vyora-task',
              JSON.stringify({ taskId: task.id, title: task.title }),
            )
          }}
          className="group flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 transition-colors hover:border-[var(--accent-primary)]/60"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {draggable && (
              <GripVertical
                className="h-4 w-4 shrink-0 text-[var(--text-muted)] cursor-grab"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                {task.title}
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                  {task.priority}
                </Badge>
                {task.due_date && (
                  <span className="text-[10px] text-[var(--text-muted)]">
                    Due {task.due_date}
                  </span>
                )}
              </div>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onScheduleTask(task)}
            aria-label={`Schedule "${task.title}"`}
            className="h-7 shrink-0 px-2 text-xs text-[var(--accent-primary-text)] hover:text-[var(--accent-primary)]"
          >
            <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Schedule
          </Button>
        </li>
      ))}
    </ul>
  )
}

export function DesktopTaskBacklogSidebar(
  props: Omit<TaskBacklogListProps, 'draggable'> & { onClose: () => void },
) {
  return (
    <aside
      aria-label="Unscheduled tasks backlog"
      className="hidden lg:flex lg:w-72 lg:shrink-0 lg:flex-col lg:rounded-xl lg:border lg:border-[var(--border-subtle)] lg:bg-[var(--bg-surface)] lg:p-4"
    >
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div>
          <h2 className="text-sm font-semibold">Unscheduled Tasks</h2>
          <p className="text-[11px] text-[var(--text-muted)]">
            Drag onto grid for a 30m block
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={props.onClose}
          aria-label="Collapse unscheduled tasks sidebar"
          className="h-7 w-7"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto pr-1 max-h-[62vh]">
        <BacklogItems {...props} draggable />
      </div>
    </aside>
  )
}

export function MobileScheduleDrawer(
  props: Omit<TaskBacklogListProps, 'draggable'> & {
    open: boolean
    onClose: () => void
  },
) {
  if (!props.open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--backdrop-scrim)] backdrop-blur-sm lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Schedule an unscheduled task"
      onClick={(e) => {
        if (e.target === e.currentTarget) props.onClose()
      }}
    >
      <div className="max-h-[75vh] w-full overflow-y-auto rounded-t-2xl border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="text-base font-semibold">Schedule a Task</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Tap a task to pick its date, start time, and duration.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={props.onClose}
            aria-label="Close schedule drawer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <BacklogItems {...props} draggable={false} />
      </div>
    </div>
  )
}
