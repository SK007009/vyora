import { TZDate } from '@date-fns/tz'
import { format, isValid, parse } from 'date-fns'
import type { Database } from '@/types/database'

export type Task = Database['public']['Tables']['tasks']['Row']
export type TaskStatus = Task['status']
export type TaskPriority = Task['priority']
export type Category = Database['public']['Tables']['categories']['Row']

export type TaskStatusFilter = 'todo' | 'done' | 'all'
export type TaskPriorityFilter = 'all' | TaskPriority
export type TaskScheduledFilter = 'all' | 'scheduled' | 'unscheduled'
export type TaskSortBy = 'due_date' | 'priority' | 'created_at'

export interface TaskFilterState {
  status: TaskStatusFilter
  priority: TaskPriorityFilter
  categoryId: 'all' | 'uncategorized' | string
  scheduled: TaskScheduledFilter
}

export const DEFAULT_TASK_FILTERS: TaskFilterState = {
  status: 'todo',
  priority: 'all',
  categoryId: 'all',
  scheduled: 'all',
}

export const CATEGORY_COLOR_PALETTE = [
  '#6366F1',
  '#10B981',
  '#06B6D4',
  '#F59E0B',
  '#EC4899',
  '#8B5CF6',
] as const

const PRIORITY_RANK: Record<TaskPriority, number> = {
  high: 3,
  medium: 2,
  low: 1,
}

/**
 * Builds an atomic status + completed_at update payload satisfying the DB check constraint:
 * (status = 'done' and completed_at is not null) or (status = 'todo' and completed_at is null).
 */
export function buildTaskStatusPayload(
  nextStatus: TaskStatus,
  nowIso: string = new Date().toISOString(),
): { status: 'done'; completed_at: string } | { status: 'todo'; completed_at: null } {
  if (nextStatus === 'done') {
    return {
      status: 'done',
      completed_at: nowIso,
    }
  }
  return {
    status: 'todo',
    completed_at: null,
  }
}

/** Validates a YYYY-MM-DD local calendar date string without calling new Date("YYYY-MM-DD"). */
export function isValidYmdDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = parse(value, 'yyyy-MM-dd', new Date(2000, 0, 1))
  return isValid(parsed) && format(parsed, 'yyyy-MM-dd') === value
}

/** Validates task title (1..200 trimmed chars) and optional due date (YYYY-MM-DD). */
export function validateTaskFields(input: {
  title: string
  description?: string
  dueDate?: string | null
}): { title: string; description: string; due_date: string | null } {
  const trimmedTitle = input.title.trim()
  if (trimmedTitle.length < 1 || trimmedTitle.length > 200) {
    throw new Error('Task title must be between 1 and 200 characters.')
  }

  const normalizedDue = input.dueDate?.trim() ? input.dueDate.trim() : null
  if (normalizedDue !== null && !isValidYmdDate(normalizedDue)) {
    throw new Error('Due date must be a valid YYYY-MM-DD calendar date.')
  }

  return {
    title: trimmedTitle,
    description: (input.description ?? '').trim(),
    due_date: normalizedDue,
  }
}

/** Validates category name (1..40 trimmed chars) and hex color. */
export function validateCategoryFields(input: {
  name: string
  color?: string
}): { name: string; color: string } {
  const trimmedName = input.name.trim()
  if (trimmedName.length < 1 || trimmedName.length > 40) {
    throw new Error('Category name must be between 1 and 40 characters.')
  }

  const candidateColor = input.color?.trim() || '#6366F1'
  const color = /^#[0-9A-Fa-f]{6}$/.test(candidateColor)
    ? candidateColor.toUpperCase()
    : '#6366F1'

  return {
    name: trimmedName,
    color,
  }
}

/** Returns today's YYYY-MM-DD calendar date in the given IANA timezone. */
export function getTodayYmdInTimeZone(timeZone: string, now: Date = new Date()): string {
  try {
    const zoned = new TZDate(now.getTime(), timeZone || 'UTC')
    return format(zoned, 'yyyy-MM-dd')
  } catch {
    return format(new TZDate(now.getTime(), 'UTC'), 'yyyy-MM-dd')
  }
}

/** Formats a YYYY-MM-DD local date safely using date-fns parse (never new Date("YYYY-MM-DD")). */
export function formatDueDateDisplay(dueDate: string): string {
  if (!isValidYmdDate(dueDate)) return dueDate
  const parsed = parse(dueDate, 'yyyy-MM-dd', new Date(2000, 0, 1))
  return format(parsed, 'MMM d, yyyy')
}

export function isTaskOverdue(task: Pick<Task, 'status' | 'due_date'>, todayYmd: string): boolean {
  if (task.status === 'done' || !task.due_date) return false
  return task.due_date < todayYmd
}

function compareDueDatesNullLast(a: string | null, b: string | null): number {
  if (a === b) return 0
  if (a === null) return 1
  if (b === null) return -1
  return a.localeCompare(b)
}

/** Pure filter + sort pipeline for TaskList. */
export function filterAndSortTasks(
  tasks: readonly Task[],
  scheduledTaskIds: ReadonlySet<string>,
  filters: TaskFilterState,
  sortBy: TaskSortBy,
): Task[] {
  const filtered = tasks.filter((task) => {
    if (filters.status !== 'all' && task.status !== filters.status) {
      return false
    }
    if (filters.priority !== 'all' && task.priority !== filters.priority) {
      return false
    }
    if (filters.categoryId === 'uncategorized') {
      if (task.category_id !== null) return false
    } else if (filters.categoryId !== 'all') {
      if (task.category_id !== filters.categoryId) return false
    }
    if (filters.scheduled !== 'all') {
      const isScheduled = scheduledTaskIds.has(task.id)
      if (filters.scheduled === 'scheduled' && !isScheduled) return false
      if (filters.scheduled === 'unscheduled' && isScheduled) return false
    }
    return true
  })

  return filtered.sort((a, b) => {
    if (sortBy === 'due_date') {
      const dueCmp = compareDueDatesNullLast(a.due_date, b.due_date)
      if (dueCmp !== 0) return dueCmp
      const prioCmp = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]
      if (prioCmp !== 0) return prioCmp
      return b.created_at.localeCompare(a.created_at)
    }

    if (sortBy === 'priority') {
      const prioCmp = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]
      if (prioCmp !== 0) return prioCmp
      const dueCmp = compareDueDatesNullLast(a.due_date, b.due_date)
      if (dueCmp !== 0) return dueCmp
      return b.created_at.localeCompare(a.created_at)
    }

    return b.created_at.localeCompare(a.created_at)
  })
}
