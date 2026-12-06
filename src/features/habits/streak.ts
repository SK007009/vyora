import { TZDate } from '@date-fns/tz'
import { differenceInCalendarDays, getISODay } from 'date-fns'
import { shiftYmd } from '@/features/agenda/layout'
import { isValidYmdDate } from '@/features/tasks/taskUtils'
import type { Database } from '@/types/database'

export type Habit = Database['public']['Tables']['habits']['Row']
export type HabitLog = Database['public']['Tables']['habit_logs']['Row']
export type HabitFrequencyType = Habit['frequency_type']

export const ALL_ISO_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const

export const ISO_WEEKDAY_LABELS: Record<number, { short: string; full: string }> = {
  1: { short: 'M', full: 'Monday' },
  2: { short: 'T', full: 'Tuesday' },
  3: { short: 'W', full: 'Wednesday' },
  4: { short: 'T', full: 'Thursday' },
  5: { short: 'F', full: 'Friday' },
  6: { short: 'S', full: 'Saturday' },
  7: { short: 'S', full: 'Sunday' },
}

function parseNoonZoned(ymd: string, timeZone: string): TZDate {
  if (!isValidYmdDate(ymd)) {
    throw new Error(`Invalid YYYY-MM-DD date: "${ymd}"`)
  }
  const [y, m, d] = ymd.split('-').map(Number)
  return new TZDate(y, m - 1, d, 12, 0, 0, 0, timeZone || 'UTC')
}

/** Returns ISO weekday (1 = Monday .. 7 = Sunday) for a YYYY-MM-DD date in timeZone. */
export function getIsoWeekday(ymd: string, timeZone: string): number {
  return getISODay(parseNoonZoned(ymd, timeZone))
}

/** Returns true if the habit is scheduled on the given local calendar date. */
export function isHabitScheduledOnDate(
  habit: Pick<Habit, 'frequency_type' | 'scheduled_days'>,
  ymd: string,
  timeZone: string,
): boolean {
  if (habit.frequency_type === 'daily') return true
  const isoDay = getIsoWeekday(ymd, timeZone)
  return habit.scheduled_days.includes(isoDay)
}

/**
 * Enforces v1 habit toggle bounds:
 * - Today and up to 7 days back are toggleable.
 * - Future dates (targetYmd > todayYmd) and dates > 7 days back are read-only.
 */
export function canToggleHabitDate(
  targetYmd: string,
  todayYmd: string,
  timeZone: string,
): boolean {
  if (!isValidYmdDate(targetYmd) || !isValidYmdDate(todayYmd)) return false
  if (targetYmd > todayYmd) return false
  const diffDays = differenceInCalendarDays(
    parseNoonZoned(todayYmd, timeZone),
    parseNoonZoned(targetYmd, timeZone),
  )
  return diffDays >= 0 && diffDays <= 7
}

/** Returns chronological array of YYYY-MM-DD dates ending at todayYmd (e.g. count=7 -> today + past 6 days). */
export function getRollingLocalDates(
  todayYmd: string,
  count: number,
  timeZone: string,
): string[] {
  const days: string[] = []
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    days.push(shiftYmd(todayYmd, -offset, timeZone))
  }
  return days
}

/**
 * Deterministic streak calculation:
 * - Walks scheduled days backward from today in profiles.timezone.
 * - If today is scheduled and completed, counts today + previous consecutive scheduled days.
 * - If today is scheduled and NOT yet completed, checks from the previous scheduled day so
 *   active streaks do not drop to 0 at 12:01 AM before today's check-off.
 * - Unscheduled rest days neither increment nor break the streak.
 */
export function calculateHabitStreak(params: {
  habit: Pick<Habit, 'frequency_type' | 'scheduled_days'>
  completedDates: ReadonlySet<string>
  todayYmd: string
  timeZone: string
  maxLookbackDays?: number
}): number {
  const {
    habit,
    completedDates,
    todayYmd,
    timeZone,
    maxLookbackDays = 365,
  } = params

  let streak = 0
  if (
    isHabitScheduledOnDate(habit, todayYmd, timeZone) &&
    completedDates.has(todayYmd)
  ) {
    streak = 1
  }

  for (let offset = 1; offset <= maxLookbackDays; offset += 1) {
    const dayYmd = shiftYmd(todayYmd, -offset, timeZone)
    if (!isHabitScheduledOnDate(habit, dayYmd, timeZone)) {
      continue
    }
    if (completedDates.has(dayYmd)) {
      streak += 1
    } else {
      break
    }
  }

  return streak
}

/**
 * Trailing 30-day consistency rate:
 * (completed scheduled days in trailing 30 days) / (total scheduled days in trailing 30 days).
 */
export function calculate30DayConsistency(params: {
  habit: Pick<Habit, 'frequency_type' | 'scheduled_days'>
  completedDates: ReadonlySet<string>
  todayYmd: string
  timeZone: string
}): { completedScheduled: number; totalScheduled: number; percentage: number } {
  const { habit, completedDates, todayYmd, timeZone } = params

  let completedScheduled = 0
  let totalScheduled = 0

  for (let offset = 0; offset < 30; offset += 1) {
    const dayYmd = shiftYmd(todayYmd, -offset, timeZone)
    if (!isHabitScheduledOnDate(habit, dayYmd, timeZone)) {
      continue
    }
    totalScheduled += 1
    if (completedDates.has(dayYmd)) {
      completedScheduled += 1
    }
  }

  const percentage =
    totalScheduled === 0
      ? 0
      : Math.round((completedScheduled / totalScheduled) * 100)

  return {
    completedScheduled,
    totalScheduled,
    percentage,
  }
}

/** Validates habit title (1..100 trimmed chars), frequency type, and scheduled weekdays (1..7). */
export function validateHabitFields(input: {
  title: string
  frequencyType: HabitFrequencyType
  scheduledDays: readonly number[]
}): {
  title: string
  frequency_type: HabitFrequencyType
  scheduled_days: number[]
} {
  const title = input.title.trim()
  if (title.length < 1 || title.length > 100) {
    throw new Error('Habit title must be between 1 and 100 characters.')
  }

  if (input.frequencyType === 'daily') {
    return {
      title,
      frequency_type: 'daily',
      scheduled_days: [...ALL_ISO_WEEKDAYS],
    }
  }

  const cleanedDays = Array.from(
    new Set(
      input.scheduledDays.filter(
        (d) => Number.isInteger(d) && d >= 1 && d <= 7,
      ),
    ),
  ).sort((a, b) => a - b)

  if (cleanedDays.length === 0) {
    throw new Error('Select at least one weekday for this habit.')
  }

  return {
    title,
    frequency_type: 'weekdays',
    scheduled_days: cleanedDays,
  }
}
