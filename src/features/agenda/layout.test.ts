import { describe, expect, it } from 'vitest'
import {
  computeDayOverlapLayout,
  getAgendaRange,
  localMinutesToUtcIsoRange,
  MAX_DAY_END_MINUTE,
  normalizeBlockMinutes,
  snapTo15Minutes,
  utcIsoToLocalDateMinutes,
} from './layout'

describe('15-minute snapping & midnight boundary clamping', () => {
  it('snaps minutes to 15-minute increments', () => {
    expect(snapTo15Minutes(0)).toBe(0)
    expect(snapTo15Minutes(7)).toBe(0)
    expect(snapTo15Minutes(8)).toBe(15)
    expect(snapTo15Minutes(52)).toBe(45)
    expect(snapTo15Minutes(53)).toBe(60)
  })

  it('enforces minimum 15-minute duration on create and resize', () => {
    expect(
      normalizeBlockMinutes({ startMinute: 540, endMinute: 542, mode: 'create' }),
    ).toEqual({ startMinute: 540, endMinute: 555 })

    expect(
      normalizeBlockMinutes({ startMinute: 600, endMinute: 580, mode: 'resize' }),
    ).toEqual({ startMinute: 600, endMinute: 615 })
  })

  it('clamps end times at 23:59 local time without crossing midnight', () => {
    const resizedLate = normalizeBlockMinutes({
      startMinute: 23 * 60 + 30,
      endMinute: 24 * 60 + 30,
      mode: 'resize',
    })
    expect(resizedLate).toEqual({
      startMinute: 23 * 60 + 30,
      endMinute: MAX_DAY_END_MINUTE,
    })

    const movedLate = normalizeBlockMinutes({
      startMinute: 23 * 60 + 45,
      endMinute: 24 * 60 + 15,
      mode: 'move',
    })
    expect(movedLate.endMinute).toBeLessThanOrEqual(MAX_DAY_END_MINUTE)
    expect(movedLate.endMinute - movedLate.startMinute).toBeGreaterThanOrEqual(15)
  })

  it('converts local minutes in IANA timezone to valid UTC ISO range', () => {
    const res = localMinutesToUtcIsoRange({
      ymd: '2026-12-06',
      startMinute: 9 * 60,
      endMinute: 10 * 60 + 30,
      timeZone: 'America/New_York',
    })
    expect(res.startAtUtc).toBe('2026-12-06T14:00:00.000Z')
    expect(res.endAtUtc).toBe('2026-12-06T15:30:00.000Z')
    expect(utcIsoToLocalDateMinutes(res.startAtUtc, 'America/New_York')).toEqual({
      ymd: '2026-12-06',
      minuteOfDay: 540,
    })
  })
})

describe('timezone-aware daily & weekly agenda range bounds', () => {
  it('computes Monday-start and Sunday-start week bounds in user timezone', () => {
    // 2026-12-06 is a Sunday
    const monWeek = getAgendaRange({
      anchorYmd: '2026-12-06',
      viewMode: 'week',
      timeZone: 'America/New_York',
      weekStartsOn: 1,
    })
    expect(monWeek.days).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ])
    expect(monWeek.rangeStartUtc).toBe('2026-11-30T05:00:00.000Z')
    expect(monWeek.rangeEndUtc).toBe('2026-12-07T05:00:00.000Z')

    const sunWeek = getAgendaRange({
      anchorYmd: '2026-12-06',
      viewMode: 'week',
      timeZone: 'America/New_York',
      weekStartsOn: 0,
    })
    expect(sunWeek.days[0]).toBe('2026-12-06')
    expect(sunWeek.days[6]).toBe('2026-12-12')
    expect(sunWeek.rangeStartUtc).toBe('2026-12-06T05:00:00.000Z')
    expect(sunWeek.rangeEndUtc).toBe('2026-12-13T05:00:00.000Z')
  })

  it('computes single-day bounds in non-UTC timezones', () => {
    const dayRange = getAgendaRange({
      anchorYmd: '2026-12-06',
      viewMode: 'day',
      timeZone: 'Asia/Kolkata',
      weekStartsOn: 1,
    })
    expect(dayRange.days).toEqual(['2026-12-06'])
    expect(dayRange.rangeStartUtc).toBe('2026-12-05T18:30:00.000Z')
    expect(dayRange.rangeEndUtc).toBe('2026-12-06T18:30:00.000Z')
  })
})

describe('computeDayOverlapLayout', () => {
  it('keeps non-overlapping and back-to-back blocks full-width without conflict', () => {
    const layout = computeDayOverlapLayout([
      { id: 'a', startMinute: 540, endMinute: 600 },
      { id: 'b', startMinute: 600, endMinute: 660 },
    ])
    expect(layout).toHaveLength(2)
    for (const item of layout) {
      expect(item.totalColumns).toBe(1)
      expect(item.hasConflict).toBe(false)
      expect(item.widthPercent).toBe(100)
      expect(item.leftPercent).toBe(0)
    }
  })

  it('lays out 2-way and 3-way overlapping blocks side-by-side with conflict flag', () => {
    const twoWay = computeDayOverlapLayout([
      { id: 'a', startMinute: 540, endMinute: 600 },
      { id: 'b', startMinute: 570, endMinute: 630 },
    ])
    expect(twoWay.map((i) => ({ id: i.block.id, col: i.column, total: i.totalColumns, conflict: i.hasConflict }))).toEqual([
      { id: 'a', col: 0, total: 2, conflict: true },
      { id: 'b', col: 1, total: 2, conflict: true },
    ])
    expect(twoWay[0].widthPercent).toBe(50)
    expect(twoWay[1].leftPercent).toBe(50)

    const threeWay = computeDayOverlapLayout([
      { id: 'a', startMinute: 540, endMinute: 660 },
      { id: 'b', startMinute: 570, endMinute: 630 },
      { id: 'c', startMinute: 600, endMinute: 690 },
    ])
    expect(threeWay.every((i) => i.totalColumns === 3 && i.hasConflict)).toBe(true)
    expect(threeWay.map((i) => i.column)).toEqual([0, 1, 2])
    expect(threeWay[2].widthPercent).toBeCloseTo(33.333, 2)
  })
})
