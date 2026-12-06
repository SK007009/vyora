import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DEFAULT_TASK_FILTERS,
  type Category,
  type TaskFilterState,
  type TaskPriorityFilter,
  type TaskScheduledFilter,
  type TaskSortBy,
  type TaskStatusFilter,
} from '@/features/tasks/taskUtils'

interface TaskFiltersProps {
  filters: TaskFilterState
  sortBy: TaskSortBy
  categories: readonly Category[]
  onFilterChange: <K extends keyof TaskFilterState>(
    key: K,
    value: TaskFilterState[K],
  ) => void
  onSortChange: (sortBy: TaskSortBy) => void
  onReset: () => void
}

const selectClasses =
  'h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]'

export function TaskFilters({
  filters,
  sortBy,
  categories,
  onFilterChange,
  onSortChange,
  onReset,
}: TaskFiltersProps) {
  const isModified =
    filters.status !== DEFAULT_TASK_FILTERS.status ||
    filters.priority !== DEFAULT_TASK_FILTERS.priority ||
    filters.categoryId !== DEFAULT_TASK_FILTERS.categoryId ||
    filters.scheduled !== DEFAULT_TASK_FILTERS.scheduled

  return (
    <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Status Segmented Toggle */}
        <div
          role="group"
          aria-label="Filter by task status"
          className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
        >
          {(
            [
              ['todo', 'Active'],
              ['done', 'Completed'],
              ['all', 'All'],
            ] as const satisfies readonly [TaskStatusFilter, string][]
          ).map(([value, label]) => {
            const active = filters.status === value
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => onFilterChange('status', value)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                  active
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>

        {isModified && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="h-8 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Filters
          </Button>
        )}
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1">
          <label
            htmlFor="filter-priority"
            className="block text-[11px] font-medium text-[var(--text-muted)]"
          >
            Priority
          </label>
          <select
            id="filter-priority"
            value={filters.priority}
            onChange={(e) =>
              onFilterChange('priority', e.target.value as TaskPriorityFilter)
            }
            className={`${selectClasses} w-full`}
          >
            <option value="all">All priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="filter-category"
            className="block text-[11px] font-medium text-[var(--text-muted)]"
          >
            Category
          </label>
          <select
            id="filter-category"
            value={filters.categoryId}
            onChange={(e) => onFilterChange('categoryId', e.target.value)}
            className={`${selectClasses} w-full`}
          >
            <option value="all">All categories</option>
            <option value="uncategorized">Uncategorized</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="filter-scheduled"
            className="block text-[11px] font-medium text-[var(--text-muted)]"
          >
            Schedule State
          </label>
          <select
            id="filter-scheduled"
            value={filters.scheduled}
            onChange={(e) =>
              onFilterChange('scheduled', e.target.value as TaskScheduledFilter)
            }
            className={`${selectClasses} w-full`}
          >
            <option value="all">All tasks</option>
            <option value="unscheduled">Unscheduled</option>
            <option value="scheduled">Scheduled</option>
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="sort-tasks"
            className="block text-[11px] font-medium text-[var(--text-muted)]"
          >
            Sort By
          </label>
          <select
            id="sort-tasks"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as TaskSortBy)}
            className={`${selectClasses} w-full`}
          >
            <option value="due_date">Due date</option>
            <option value="priority">Priority</option>
            <option value="created_at">Created time</option>
          </select>
        </div>
      </div>
    </div>
  )
}
