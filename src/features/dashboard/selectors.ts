import {
  getAgendaRange,
  MAX_DAY_END_MINUTE,
  utcIsoToLocalDateMinutes,
} from '@/features/agenda/layout'
import {
  calculateHabitStreak,
  isHabitScheduledOnDate,
  type Habit,
  type HabitLog,
} from '@/features/habits/streak'
import type { Task, TaskPriority } from '@/features/tasks/taskUtils'
import type { AgendaBlock } from '@/services/timeBlocks'

export interface TimelineBlockItem {
  block: AgendaBlock
  startMinute: number
  endMinute: number
  durationMinutes: number
  isDoneLinked: boolean
}

export interface PriorityTaskItem {
  task: Task
  reason: 'overdue' | 'due_today' | 'high_priority'
}

export interface TodayHabitItem {
  habit: Habit
  completedToday: boolean
  streak: number
}

export interface DailyProgressMetrics {
  tasksCompletedToday: number
  habitsCompletedToday: number
  habitsScheduledToday: number
  totalBlockedMinutes: number
  totalBlockedHoursLabel: string
}

const PRIORITY_RANK: Record<TaskPriority, number> = {
  high: 3,
  medium: 2,
  low: 1,
}

const REASON_RANK: Record<PriorityTaskItem['reason'], number> = {
  overdue: 0,
  due_today: 1,
  high_priority: 2,
}

/**
 * Selects and sorts all time blocks overlapping today's local calendar date (00:00-23:59)
 * strictly in the user's IANA timezone.
 */
export function selectTodaysTimeline(params: {
  blocks: readonly AgendaBlock[]
  todayYmd: string
  timeZone: string
}): TimelineBlockItem[] {
  const { blocks, todayYmd, timeZone } = params
  const { rangeStartUtc, rangeEndUtc } = getAgendaRange({
    anchorYmd: todayYmd,
    viewMode: 'day',
    timeZone,
    weekStartsOn: 1,
  })

  const dayStartMs = Date.parse(rangeStartUtc)
  const dayEndMs = Date.parse(rangeEndUtc)

  const overlapping = blocks
    .filter((b) => {
      const startMs = Date.parse(b.start_at)
      const endMs = Date.parse(b.end_at)
      return startMs < dayEndMs && endMs > dayStartMs
    })
    .sort((a, b) => {
      const cmp = a.start_at.localeCompare(b.start_at)
      if (cmp !== 0) return cmp
      const endCmp = a.end_at.localeCompare(b.end_at)
      return endCmp !== 0 ? endCmp : a.id.localeCompare(b.id)
    })

  return overlapping.map((block) => {
    const startMs = Math.max(Date.parse(block.start_at), dayStartMs)
    const endMs = Math.min(Date.parse(block.end_at), dayEndMs)
    const clampedDuration = Math.max(0, Math.round((endMs - startMs) / 60_000))

    const startLocal = utcIsoToLocalDateMinutes(
      new Date(startMs).toISOString(),
      timeZone,
    )
    const endLocal = utcIsoToLocalDateMinutes(
      new Date(endMs).toISOString(),
      timeZone,
    )

    const startMinute = startLocal.ymd === todayYmd ? startLocal.minuteOfDay : 0
    const endMinute =
      endLocal.ymd === todayYmd ? endLocal.minuteOfDay : MAX_DAY_END_MINUTE

    return {
      block,
      startMinute,
      endMinute: Math.max(startMinute, endMinute),
      durationMinutes: clampedDuration,
      isDoneLinked: block.task?.status === 'done',
    }
  })
}

/**
 * Selects active ('todo') priority tasks matching overdue, due today, or high priority,
 * ordered deterministically (overdue -> due today -> high priority -> soonest due date)
 * and capped to the top N items (default 5) while returning the full matching count.
 */
export function selectTodaysPriorities(params: {
  tasks: readonly Task[]
  todayYmd: string
  limit?: number
}): { items: PriorityTaskItem[]; totalCount: number } {
  const { tasks, todayYmd, limit = 5 } = params

  const matched: PriorityTaskItem[] = []
  for (const task of tasks) {
    if (task.status !== 'todo') continue

    if (task.due_date !== null && task.due_date < todayYmd) {
      matched.push({ task, reason: 'overdue' })
    } else if (task.due_date === todayYmd) {
      matched.push({ task, reason: 'due_today' })
    } else if (task.priority === 'high') {
      matched.push({ task, reason: 'high_priority' })
    }
  }

  matched.sort((a, b) => {
    const reasonCmp = REASON_RANK[a.reason] - REASON_RANK[b.reason]
    if (reasonCmp !== 0) return reasonCmp

    const aDue = a.task.due_date
    const bDue = b.task.due_date
    if (aDue !== bDue) {
      if (aDue === null) return 1
      if (bDue === null) return -1
      return aDue.localeCompare(bDue)
    }

    const prioCmp = PRIORITY_RANK[b.task.priority] - PRIORITY_RANK[a.task.priority]
    if (prioCmp !== 0) return prioCmp

    return b.task.created_at.localeCompare(a.task.created_at)
  })

  return {
    items: matched.slice(0, limit),
    totalCount: matched.length,
  }
}

/**
 * Selects active habits scheduled for today's ISO weekday in profiles.timezone,
 * paired with today's completion state and current streak.
 */
export function selectTodaysHabits(params: {
  habits: readonly Habit[]
  logs: readonly HabitLog[]
  todayYmd: string
  timeZone: string
}): TodayHabitItem[] {
  const { habits, logs, todayYmd, timeZone } = params

  const completedDatesByHabit = new Map<string, Set<string>>()
  for (const log of logs) {
    let set = completedDatesByHabit.get(log.habit_id)
    if (!set) {
      set = new Set<string>()
      completedDatesByHabit.set(log.habit_id, set)
    }
    set.add(log.log_date)
  }

  return habits
    .filter(
      (habit) =>
        !habit.archived && isHabitScheduledOnDate(habit, todayYmd, timeZone),
    )
    .map((habit) => {
      const completedDates =
        completedDatesByHabit.get(habit.id) ?? new Set<string>()
      return {
        habit,
        completedToday: completedDates.has(todayYmd),
        streak: calculateHabitStreak({
          habit,
          completedDates,
          todayYmd,
          timeZone,
        }),
      }
    })
}

/** Formats total minutes as clean hours string (e.g., 0 -> "0h", 90 -> "1.5h", 120 -> "2h"). */
export function formatBlockedHoursLabel(totalMinutes: number): string {
  if (totalMinutes <= 0) return '0h'
  const roundedTenths = Math.round((totalMinutes / 60) * 10) / 10
  return Number.isInteger(roundedTenths)
    ? `${roundedTenths}h`
    : `${roundedTenths.toFixed(1)}h`
}

/** Computes the 3 Daily Progress Strip metrics strictly in profiles.timezone. */
export function selectDailyProgress(params: {
  tasks: readonly Task[]
  todaysHabits: readonly TodayHabitItem[]
  todaysTimeline: readonly TimelineBlockItem[]
  todayYmd: string
  timeZone: string
}): DailyProgressMetrics {
  const { tasks, todaysHabits, todaysTimeline, todayYmd, timeZone } = params

  let tasksCompletedToday = 0
  for (const task of tasks) {
    if (task.status === 'done' && task.completed_at) {
      const completedLocal = utcIsoToLocalDateMinutes(
        task.completed_at,
        timeZone,
      )
      if (completedLocal.ymd === todayYmd) {
        tasksCompletedToday += 1
      }
    }
  }

  const habitsScheduledToday = todaysHabits.length
  const habitsCompletedToday = todaysHabits.filter((h) => h.completedToday).length
  const totalBlockedMinutes = todaysTimeline.reduce(
    (sum, item) => sum + item.durationMinutes,
    0,
  )

  return {
    tasksCompletedToday,
    habitsCompletedToday,
    habitsScheduledToday,
    totalBlockedMinutes,
    totalBlockedHoursLabel: formatBlockedHoursLabel(totalBlockedMinutes),
  }
}
