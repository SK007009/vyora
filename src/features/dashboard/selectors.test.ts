import { describe, expect, it } from 'vitest'
import type { Habit, HabitLog } from '@/features/habits/streak'
import type { Task } from '@/features/tasks/taskUtils'
import type { AgendaBlock } from '@/services/timeBlocks'
import {
  formatBlockedHoursLabel,
  selectDailyProgress,
  selectTodaysHabits,
  selectTodaysPriorities,
  selectTodaysTimeline,
} from './selectors'

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    user_id: 'user-1',
    category_id: null,
    title: 'Task',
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

function makeBlock(overrides: Partial<AgendaBlock> = {}): AgendaBlock {
  return {
    id: 'block-1',
    user_id: 'user-1',
    task_id: null,
    title: 'Focus Block',
    start_at: '2026-12-06T14:00:00.000Z',
    end_at: '2026-12-06T15:00:00.000Z',
    created_at: '2026-12-06T08:00:00.000Z',
    updated_at: '2026-12-06T08:00:00.000Z',
    task: null,
    ...overrides,
  }
}

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'habit-1',
    user_id: 'user-1',
    title: 'Meditate',
    frequency_type: 'daily',
    scheduled_days: [1, 2, 3, 4, 5, 6, 7],
    archived: false,
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('selectTodaysPriorities', () => {
  it('orders overdue -> due today -> high priority -> soonest due date and caps at 5', () => {
    const todayYmd = '2026-12-06'
    const tasks: Task[] = [
      makeTask({ id: 'done-high', status: 'done', priority: 'high', completed_at: '2026-12-06T10:00:00.000Z' }),
      makeTask({ id: 'low-future', priority: 'low', due_date: '2026-12-09' }),
      makeTask({ id: 'high-null', priority: 'high', due_date: null }),
      makeTask({ id: 'high-later', priority: 'high', due_date: '2026-12-10' }),
      makeTask({ id: 'high-soon', priority: 'high', due_date: '2026-12-07' }),
      makeTask({ id: 'due-today-med', priority: 'medium', due_date: '2026-12-06' }),
      makeTask({ id: 'due-today-high', priority: 'high', due_date: '2026-12-06' }),
      makeTask({ id: 'overdue-newer', priority: 'low', due_date: '2026-12-05' }),
      makeTask({ id: 'overdue-oldest', priority: 'low', due_date: '2026-12-03' }),
    ]

    const result = selectTodaysPriorities({ tasks, todayYmd, limit: 5 })
    expect(result.totalCount).toBe(7)
    expect(result.items.map((i) => i.task.id)).toEqual([
      'overdue-oldest',
      'overdue-newer',
      'due-today-high',
      'due-today-med',
      'high-soon',
    ])
    expect(result.items.map((i) => i.reason)).toEqual([
      'overdue',
      'overdue',
      'due_today',
      'due_today',
      'high_priority',
    ])
  })
})

describe('selectTodaysHabits', () => {
  it('filters out archived habits and unscheduled weekday habits in user timezone', () => {
    // 2026-12-06 is Sunday (ISO weekday 7)
    const habits: Habit[] = [
      makeHabit({ id: 'h-daily', frequency_type: 'daily', scheduled_days: [1, 2, 3, 4, 5, 6, 7] }),
      makeHabit({ id: 'h-sun', frequency_type: 'weekdays', scheduled_days: [7] }),
      makeHabit({ id: 'h-mon-fri', frequency_type: 'weekdays', scheduled_days: [1, 2, 3, 4, 5] }),
      makeHabit({ id: 'h-archived', archived: true, frequency_type: 'daily' }),
    ]
    const logs: HabitLog[] = [
      { id: 'l1', user_id: 'user-1', habit_id: 'h-daily', log_date: '2026-12-05', completed_at: '2026-12-05T12:00:00Z' },
      { id: 'l2', user_id: 'user-1', habit_id: 'h-sun', log_date: '2026-12-06', completed_at: '2026-12-06T12:00:00Z' },
    ]

    const todays = selectTodaysHabits({
      habits,
      logs,
      todayYmd: '2026-12-06',
      timeZone: 'America/New_York',
    })

    expect(todays.map((item) => item.habit.id)).toEqual(['h-daily', 'h-sun'])
    expect(todays[0]).toMatchObject({ completedToday: false, streak: 1 })
    expect(todays[1]).toMatchObject({ completedToday: true, streak: 1 })
  })
})

describe('selectTodaysTimeline & selectDailyProgress', () => {
  it('evaluates tasks completed today strictly in profiles.timezone and sums fractional hours', () => {
    // 2026-12-06T20:00:00.000Z:
    // - In America/New_York (UTC-5): 2026-12-06 15:00 (Dec 6)
    // - In Asia/Tokyo (UTC+9): 2026-12-07 05:00 (Dec 7)
    const tasks: Task[] = [
      makeTask({ id: 't1', status: 'done', completed_at: '2026-12-06T20:00:00.000Z' }),
      makeTask({ id: 't2', status: 'done', completed_at: '2026-12-06T03:00:00.000Z' }), // NY: Dec 5 22:00; Tokyo: Dec 6 12:00
    ]

    // Two blocks on 2026-12-06 in NY (UTC-5): 09:00-11:00 (120m) and 13:00-14:30 (90m) -> 210m = 3.5h
    const blocks: AgendaBlock[] = [
      makeBlock({
        id: 'b1',
        start_at: '2026-12-06T14:00:00.000Z',
        end_at: '2026-12-06T16:00:00.000Z',
      }),
      makeBlock({
        id: 'b2',
        start_at: '2026-12-06T18:00:00.000Z',
        end_at: '2026-12-06T19:30:00.000Z',
      }),
    ]

    const nyTimeline = selectTodaysTimeline({
      blocks,
      todayYmd: '2026-12-06',
      timeZone: 'America/New_York',
    })
    expect(nyTimeline).toHaveLength(2)

    const nyProgress = selectDailyProgress({
      tasks,
      todaysHabits: [],
      todaysTimeline: nyTimeline,
      todayYmd: '2026-12-06',
      timeZone: 'America/New_York',
    })
    expect(nyProgress.tasksCompletedToday).toBe(1) // t1 only
    expect(nyProgress.totalBlockedMinutes).toBe(210)
    expect(nyProgress.totalBlockedHoursLabel).toBe('3.5h')

    const tokyoProgress = selectDailyProgress({
      tasks,
      todaysHabits: [],
      todaysTimeline: [],
      todayYmd: '2026-12-06',
      timeZone: 'Asia/Tokyo',
    })
    expect(tokyoProgress.tasksCompletedToday).toBe(1) // t2 only
    expect(tokyoProgress.totalBlockedHoursLabel).toBe('0h')
  })

  it('formats zero, whole, and fractional hour durations cleanly', () => {
    expect(formatBlockedHoursLabel(0)).toBe('0h')
    expect(formatBlockedHoursLabel(30)).toBe('0.5h')
    expect(formatBlockedHoursLabel(120)).toBe('2h')
    expect(formatBlockedHoursLabel(210)).toBe('3.5h')
  })
})
