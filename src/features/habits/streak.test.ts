import { describe, expect, it } from 'vitest'
import {
  calculate30DayConsistency,
  calculateHabitStreak,
  canToggleHabitDate,
  getRollingLocalDates,
  isHabitScheduledOnDate,
  validateHabitFields,
} from './streak'

describe('calculateHabitStreak', () => {
  const dailyHabit = {
    frequency_type: 'daily' as const,
    scheduled_days: [1, 2, 3, 4, 5, 6, 7],
  }

  it('preserves active streak at 12:01 AM before today is checked off', () => {
    // Today is 2026-12-06, not yet checked; Dec 4 & Dec 5 are completed
    const completed = new Set(['2026-12-04', '2026-12-05'])
    expect(
      calculateHabitStreak({
        habit: dailyHabit,
        completedDates: completed,
        todayYmd: '2026-12-06',
        timeZone: 'America/New_York',
      }),
    ).toBe(2)

    // Once today (Dec 6) is checked off, streak increments to 3
    completed.add('2026-12-06')
    expect(
      calculateHabitStreak({
        habit: dailyHabit,
        completedDates: completed,
        todayYmd: '2026-12-06',
        timeZone: 'America/New_York',
      }),
    ).toBe(3)
  })

  it('resets streak to 0 when the previous scheduled day was missed', () => {
    const completed = new Set(['2026-12-04']) // Missed Dec 5
    expect(
      calculateHabitStreak({
        habit: dailyHabit,
        completedDates: completed,
        todayYmd: '2026-12-06',
        timeZone: 'UTC',
      }),
    ).toBe(0)
  })

  it('skips unscheduled weekday rest days without incrementing or breaking the streak', () => {
    // Mon/Wed/Fri habit: [1, 3, 5]
    // 2026-12-06 is Sunday (rest day), 2026-12-05 is Saturday (rest day)
    // 2026-12-04 is Friday, 2026-12-02 is Wednesday, 2026-11-30 is Monday
    const mwfHabit = {
      frequency_type: 'weekdays' as const,
      scheduled_days: [1, 3, 5],
    }

    const completed = new Set(['2026-12-04', '2026-12-02'])
    expect(
      calculateHabitStreak({
        habit: mwfHabit,
        completedDates: completed,
        todayYmd: '2026-12-06',
        timeZone: 'America/New_York',
      }),
    ).toBe(2)

    // On Monday 2026-12-07 before checking off today, Fri+Wed streak remains 2
    expect(
      calculateHabitStreak({
        habit: mwfHabit,
        completedDates: completed,
        todayYmd: '2026-12-07',
        timeZone: 'America/New_York',
      }),
    ).toBe(2)
  })
})

describe('calculate30DayConsistency', () => {
  it('computes completed scheduled days over total scheduled days in trailing 30 days', () => {
    const dailyHabit = {
      frequency_type: 'daily' as const,
      scheduled_days: [1, 2, 3, 4, 5, 6, 7],
    }
    const last15 = getRollingLocalDates('2026-12-06', 15, 'UTC')
    const result = calculate30DayConsistency({
      habit: dailyHabit,
      completedDates: new Set(last15),
      todayYmd: '2026-12-06',
      timeZone: 'UTC',
    })
    expect(result).toEqual({
      completedScheduled: 15,
      totalScheduled: 30,
      percentage: 50,
    })
  })

  it('ignores unscheduled rest days in 30-day denominator for weekday habits', () => {
    // Only Sundays [7]
    const sundayHabit = {
      frequency_type: 'weekdays' as const,
      scheduled_days: [7],
    }
    // In trailing 30 days ending Sunday 2026-12-06:
    // Sundays are 2026-12-06, 2026-11-29, 2026-11-22, 2026-11-15, 2026-11-08 (5 Sundays in 30 days)
    const completed = new Set(['2026-12-06', '2026-11-29', '2026-11-15'])
    const result = calculate30DayConsistency({
      habit: sundayHabit,
      completedDates: completed,
      todayYmd: '2026-12-06',
      timeZone: 'UTC',
    })
    expect(result).toEqual({
      completedScheduled: 3,
      totalScheduled: 5,
      percentage: 60,
    })
  })
})

describe('toggle bounds & habit validation', () => {
  it('allows today and up to 7 days back, blocking future dates and >7 days back', () => {
    expect(canToggleHabitDate('2026-12-06', '2026-12-06', 'Asia/Kolkata')).toBe(true)
    expect(canToggleHabitDate('2026-11-29', '2026-12-06', 'Asia/Kolkata')).toBe(true)
    expect(canToggleHabitDate('2026-11-28', '2026-12-06', 'Asia/Kolkata')).toBe(false)
    expect(canToggleHabitDate('2026-12-07', '2026-12-06', 'Asia/Kolkata')).toBe(false)
  })

  it('validates habit fields and weekday schedule checks', () => {
    expect(
      validateHabitFields({
        title: '  Morning Mobility ',
        frequencyType: 'weekdays',
        scheduledDays: [5, 1, 3, 3],
      }),
    ).toEqual({
      title: 'Morning Mobility',
      frequency_type: 'weekdays',
      scheduled_days: [1, 3, 5],
    })

    expect(() =>
      validateHabitFields({
        title: '   ',
        frequencyType: 'daily',
        scheduledDays: [],
      }),
    ).toThrow()

    expect(() =>
      validateHabitFields({
        title: 'Empty weekdays',
        frequencyType: 'weekdays',
        scheduledDays: [],
      }),
    ).toThrow()

    expect(
      isHabitScheduledOnDate(
        { frequency_type: 'weekdays', scheduled_days: [1, 3, 5] },
        '2026-12-06',
        'UTC',
      ),
    ).toBe(false)
  })
})
