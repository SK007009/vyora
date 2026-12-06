import { describe, expect, it } from 'vitest'
import {
  buildTaskStatusPayload,
  DEFAULT_TASK_FILTERS,
  filterAndSortTasks,
  formatDueDateDisplay,
  getTodayYmdInTimeZone,
  isTaskOverdue,
  isValidYmdDate,
  validateCategoryFields,
  validateTaskFields,
  type Task,
} from './taskUtils'

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    user_id: 'user-1',
    category_id: null,
    title: 'Default Task',
    description: '',
    status: 'todo',
    priority: 'medium',
    due_date: null,
    completed_at: null,
    created_at: '2026-12-01T10:00:00.000Z',
    updated_at: '2026-12-01T10:00:00.000Z',
    ...overrides,
  }
}

describe('buildTaskStatusPayload', () => {
  it('sets status=done and non-null completed_at when completing', () => {
    const payload = buildTaskStatusPayload('done', '2026-12-06T03:00:00.000Z')
    expect(payload).toEqual({
      status: 'done',
      completed_at: '2026-12-06T03:00:00.000Z',
    })
  })

  it('sets status=todo and completed_at=null when reopening', () => {
    const payload = buildTaskStatusPayload('todo')
    expect(payload).toEqual({
      status: 'todo',
      completed_at: null,
    })
  })
})

describe('validation helpers', () => {
  it('validates trimmed task titles (1-200) and YYYY-MM-DD due dates', () => {
    expect(
      validateTaskFields({
        title: '  Ship Phase 2  ',
        description: '  details ',
        dueDate: '2026-12-10',
      }),
    ).toEqual({
      title: 'Ship Phase 2',
      description: 'details',
      due_date: '2026-12-10',
    })

    expect(() => validateTaskFields({ title: '   ' })).toThrow()
    expect(() => validateTaskFields({ title: 'a'.repeat(201) })).toThrow()
    expect(() =>
      validateTaskFields({ title: 'Bad date', dueDate: '2026-02-30' }),
    ).toThrow()
    expect(isValidYmdDate('2026-02-28')).toBe(true)
    expect(isValidYmdDate('2026-02-29')).toBe(false)
  })

  it('validates category name length (1-40) and normalizes color', () => {
    expect(validateCategoryFields({ name: '  Deep Work ', color: '#06b6d4' })).toEqual({
      name: 'Deep Work',
      color: '#06B6D4',
    })
    expect(() => validateCategoryFields({ name: '' })).toThrow()
    expect(() => validateCategoryFields({ name: 'x'.repeat(41) })).toThrow()
  })
})

describe('timezone-safe date helpers', () => {
  it('computes today YYYY-MM-DD in the user IANA timezone', () => {
    // 2026-12-06T20:30:00Z is Dec 6 in UTC/NY, Dec 7 in Asia/Tokyo (UTC+9)
    const instant = new Date('2026-12-06T20:30:00.000Z')
    expect(getTodayYmdInTimeZone('America/New_York', instant)).toBe('2026-12-06')
    expect(getTodayYmdInTimeZone('Asia/Tokyo', instant)).toBe('2026-12-07')
  })

  it('formats YYYY-MM-DD dates and detects overdue tasks cleanly', () => {
    expect(formatDueDateDisplay('2026-12-06')).toBe('Dec 6, 2026')
    expect(
      isTaskOverdue(makeTask({ status: 'todo', due_date: '2026-12-05' }), '2026-12-06'),
    ).toBe(true)
    expect(
      isTaskOverdue(makeTask({ status: 'done', due_date: '2026-12-05' }), '2026-12-06'),
    ).toBe(false)
  })
})

describe('filterAndSortTasks', () => {
  const t1 = makeTask({
    id: 't1',
    priority: 'low',
    due_date: '2026-12-08',
    category_id: 'cat-a',
    created_at: '2026-12-01T10:00:00.000Z',
  })
  const t2 = makeTask({
    id: 't2',
    priority: 'high',
    due_date: null,
    category_id: 'cat-b',
    created_at: '2026-12-03T10:00:00.000Z',
  })
  const t3 = makeTask({
    id: 't3',
    priority: 'medium',
    due_date: '2026-12-06',
    category_id: null,
    created_at: '2026-12-02T10:00:00.000Z',
  })
  const t4 = makeTask({
    id: 't4',
    status: 'done',
    completed_at: '2026-12-05T12:00:00.000Z',
    priority: 'high',
    due_date: '2026-12-05',
    category_id: 'cat-a',
    created_at: '2026-12-04T10:00:00.000Z',
  })

  const tasks = [t1, t2, t3, t4]
  const scheduled = new Set(['t2', 't4'])

  it('filters by status, priority, category, and scheduled state', () => {
    expect(
      filterAndSortTasks(tasks, scheduled, DEFAULT_TASK_FILTERS, 'created_at').map((t) => t.id),
    ).toEqual(['t2', 't3', 't1'])

    expect(
      filterAndSortTasks(
        tasks,
        scheduled,
        { status: 'done', priority: 'all', categoryId: 'all', scheduled: 'all' },
        'created_at',
      ).map((t) => t.id),
    ).toEqual(['t4'])

    expect(
      filterAndSortTasks(
        tasks,
        scheduled,
        { status: 'todo', priority: 'all', categoryId: 'uncategorized', scheduled: 'unscheduled' },
        'created_at',
      ).map((t) => t.id),
    ).toEqual(['t3'])

    expect(
      filterAndSortTasks(
        tasks,
        scheduled,
        { status: 'all', priority: 'high', categoryId: 'cat-a', scheduled: 'scheduled' },
        'created_at',
      ).map((t) => t.id),
    ).toEqual(['t4'])
  })

  it('sorts by due_date (nulls last), priority, and created_at', () => {
    expect(
      filterAndSortTasks(tasks, scheduled, DEFAULT_TASK_FILTERS, 'due_date').map((t) => t.id),
    ).toEqual(['t3', 't1', 't2'])

    expect(
      filterAndSortTasks(tasks, scheduled, DEFAULT_TASK_FILTERS, 'priority').map((t) => t.id),
    ).toEqual(['t2', 't3', 't1'])

    expect(
      filterAndSortTasks(tasks, scheduled, DEFAULT_TASK_FILTERS, 'created_at').map((t) => t.id),
    ).toEqual(['t2', 't3', 't1'])
  })
})
