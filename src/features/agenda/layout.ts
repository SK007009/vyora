import { TZDate } from '@date-fns/tz'
import { addDays, format, startOfWeek } from 'date-fns'
import { isValidYmdDate } from '@/features/tasks/taskUtils'

export const MIN_BLOCK_MINUTES = 15
export const SNAP_MINUTES = 15
export const MAX_DAY_END_MINUTE = 23 * 60 + 59 // 1439 (23:59 local time)
export const MAX_SNAPPED_START_MINUTE = 23 * 60 + 30 // 1410 (23:30 + 15m <= 23:59)

export type AgendaViewMode = 'day' | 'week'

export interface MinuteBlock {
  id: string
  startMinute: number
  endMinute: number
}

export interface PositionedBlock<T extends MinuteBlock> {
  block: T
  column: number
  totalColumns: number
  hasConflict: boolean
  leftPercent: number
  widthPercent: number
}

/** Parses YYYY-MM-DD safely without new Date("YYYY-MM-DD"). */
function parseYmdParts(ymd: string): { year: number; month: number; day: number } {
  if (!isValidYmdDate(ymd)) {
    throw new Error(`Invalid YYYY-MM-DD date: "${ymd}"`)
  }
  const [y, m, d] = ymd.split('-').map(Number)
  return { year: y, month: m, day: d }
}

/** Snaps any minute value to the nearest 15-minute increment. */
export function snapTo15Minutes(minute: number): number {
  return Math.round(minute / SNAP_MINUTES) * SNAP_MINUTES
}

/**
 * Normalizes a local-day block [startMinute, endMinute] to enforce:
 * - 15-minute snap increments
 * - minimum 15-minute duration
 * - local midnight boundary clamp at 23:59 (1439)
 */
export function normalizeBlockMinutes(params: {
  startMinute: number
  endMinute: number
  mode: 'create' | 'move' | 'resize'
}): { startMinute: number; endMinute: number } {
  const { startMinute, endMinute, mode } = params

  if (mode === 'move') {
    const duration = Math.max(MIN_BLOCK_MINUTES, Math.round(endMinute - startMinute))
    let nextStart = Math.max(0, snapTo15Minutes(startMinute))
    if (nextStart > MAX_SNAPPED_START_MINUTE) {
      nextStart = MAX_SNAPPED_START_MINUTE
    }
    const nextEnd = Math.min(MAX_DAY_END_MINUTE, nextStart + duration)
    if (nextEnd - nextStart < MIN_BLOCK_MINUTES) {
      nextStart = Math.max(0, nextEnd - MIN_BLOCK_MINUTES)
    }
    return { startMinute: nextStart, endMinute: nextEnd }
  }

  let nextStart = Math.max(0, Math.min(MAX_SNAPPED_START_MINUTE, snapTo15Minutes(startMinute)))
  const rawSnappedEnd = snapTo15Minutes(endMinute)
  let nextEnd = Math.min(MAX_DAY_END_MINUTE, rawSnappedEnd)

  if (nextEnd - nextStart < MIN_BLOCK_MINUTES) {
    nextEnd = Math.min(MAX_DAY_END_MINUTE, nextStart + MIN_BLOCK_MINUTES)
    if (nextEnd - nextStart < MIN_BLOCK_MINUTES) {
      nextStart = Math.max(0, nextEnd - MIN_BLOCK_MINUTES)
    }
  }

  return { startMinute: nextStart, endMinute: nextEnd }
}

/**
 * Converts a local calendar date (YYYY-MM-DD) + minute offsets in the user's
 * IANA timezone into UTC ISO timestamps, enforcing v1 invariants.
 */
export function localMinutesToUtcIsoRange(params: {
  ymd: string
  startMinute: number
  endMinute: number
  timeZone: string
}): { startAtUtc: string; endAtUtc: string; startMinute: number; endMinute: number } {
  const { ymd, startMinute, endMinute, timeZone } = params
  const { year, month, day } = parseYmdParts(ymd)
  const clampedStart = Math.max(
    0,
    Math.min(MAX_DAY_END_MINUTE - MIN_BLOCK_MINUTES, Math.round(startMinute)),
  )
  const clampedEnd = Math.min(
    MAX_DAY_END_MINUTE,
    Math.max(clampedStart + MIN_BLOCK_MINUTES, Math.round(endMinute)),
  )

  const tz = timeZone || 'UTC'
  const startHour = Math.floor(clampedStart / 60)
  const startMin = clampedStart % 60
  const endHour = Math.floor(clampedEnd / 60)
  const endMin = clampedEnd % 60

  const startZoned = new TZDate(year, month - 1, day, startHour, startMin, 0, 0, tz)
  const endZoned = new TZDate(year, month - 1, day, endHour, endMin, 0, 0, tz)

  return {
    startAtUtc: new Date(startZoned.getTime()).toISOString(),
    endAtUtc: new Date(endZoned.getTime()).toISOString(),
    startMinute: clampedStart,
    endMinute: clampedEnd,
  }
}

/**
 * Converts a UTC ISO timestamp into local YYYY-MM-DD and minute-of-day [0..1439]
 * in the user's IANA timezone.
 */
export function utcIsoToLocalDateMinutes(
  isoString: string,
  timeZone: string,
): { ymd: string; minuteOfDay: number } {
  const instant = new Date(isoString)
  if (Number.isNaN(instant.getTime())) {
    throw new Error(`Invalid timestamp: "${isoString}"`)
  }
  const tz = timeZone || 'UTC'
  const zoned = new TZDate(instant.getTime(), tz)
  return {
    ymd: format(zoned, 'yyyy-MM-dd'),
    minuteOfDay: zoned.getHours() * 60 + zoned.getMinutes(),
  }
}

/** Computes Daily or Weekly agenda date list and UTC [start, end) boundaries. */
export function getAgendaRange(params: {
  anchorYmd: string
  viewMode: AgendaViewMode
  timeZone: string
  weekStartsOn: 0 | 1
}): {
  days: string[]
  rangeStartUtc: string
  rangeEndUtc: string
} {
  const { anchorYmd, viewMode, timeZone, weekStartsOn } = params
  const tz = timeZone || 'UTC'
  const { year, month, day } = parseYmdParts(anchorYmd)
  // Anchor at 12:00 local time to stay completely immune to DST midnight shifts.
  const noonZoned = new TZDate(year, month - 1, day, 12, 0, 0, 0, tz)

  const startDay =
    viewMode === 'day'
      ? noonZoned
      : startOfWeek(noonZoned, { weekStartsOn })

  const count = viewMode === 'day' ? 1 : 7
  const days: string[] = []
  for (let i = 0; i < count; i += 1) {
    days.push(format(addDays(startDay, i), 'yyyy-MM-dd'))
  }

  const firstParts = parseYmdParts(days[0])
  const afterLastZoned = addDays(startDay, count)
  const afterLastParts = parseYmdParts(format(afterLastZoned, 'yyyy-MM-dd'))

  const rangeStartZoned = new TZDate(
    firstParts.year,
    firstParts.month - 1,
    firstParts.day,
    0,
    0,
    0,
    0,
    tz,
  )
  const rangeEndZoned = new TZDate(
    afterLastParts.year,
    afterLastParts.month - 1,
    afterLastParts.day,
    0,
    0,
    0,
    0,
    tz,
  )

  return {
    days,
    rangeStartUtc: new Date(rangeStartZoned.getTime()).toISOString(),
    rangeEndUtc: new Date(rangeEndZoned.getTime()).toISOString(),
  }
}

/** Shifts a YYYY-MM-DD date by deltaDays in the given IANA timezone. */
export function shiftYmd(ymd: string, deltaDays: number, timeZone: string): string {
  const tz = timeZone || 'UTC'
  const { year, month, day } = parseYmdParts(ymd)
  const noonZoned = new TZDate(year, month - 1, day, 12, 0, 0, 0, tz)
  return format(addDays(noonZoned, deltaDays), 'yyyy-MM-dd')
}

/** Formats minute-of-day (e.g., 540 -> "09:00", 855 -> "14:15"). */
export function formatMinuteOfDay(minute: number): string {
  const clamped = Math.max(0, Math.min(MAX_DAY_END_MINUTE, Math.round(minute)))
  const h = Math.floor(clamped / 60)
  const m = clamped % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** Formats day column header (e.g., "Sun Dec 6"). */
export function formatDayHeader(
  ymd: string,
  timeZone: string,
): { weekday: string; dateLabel: string } {
  const tz = timeZone || 'UTC'
  const { year, month, day } = parseYmdParts(ymd)
  const noonZoned = new TZDate(year, month - 1, day, 12, 0, 0, 0, tz)
  return {
    weekday: format(noonZoned, 'EEE'),
    dateLabel: format(noonZoned, 'MMM d'),
  }
}

/**
 * Arranges overlapping blocks within a single day into equal-width side-by-side columns.
 * Adjacent blocks (endMinute === next.startMinute) do NOT conflict.
 */
export function computeDayOverlapLayout<T extends MinuteBlock>(
  blocks: readonly T[],
): PositionedBlock<T>[] {
  if (blocks.length === 0) return []

  const sorted = [...blocks].sort((a, b) => {
    if (a.startMinute !== b.startMinute) return a.startMinute - b.startMinute
    if (a.endMinute !== b.endMinute) return b.endMinute - a.endMinute
    return a.id.localeCompare(b.id)
  })

  // Partition into connected overlap clusters
  const clusters: T[][] = []
  let currentCluster: T[] = []
  let clusterMaxEnd = -1

  for (const block of sorted) {
    if (currentCluster.length === 0 || block.startMinute < clusterMaxEnd) {
      currentCluster.push(block)
      clusterMaxEnd = Math.max(clusterMaxEnd, block.endMinute)
    } else {
      clusters.push(currentCluster)
      currentCluster = [block]
      clusterMaxEnd = block.endMinute
    }
  }
  if (currentCluster.length > 0) {
    clusters.push(currentCluster)
  }

  const positioned: PositionedBlock<T>[] = []

  for (const cluster of clusters) {
    const columnEnds: number[] = []
    const assignments: { block: T; column: number }[] = []

    for (const block of cluster) {
      let assignedCol = columnEnds.findIndex((endMin) => endMin <= block.startMinute)
      if (assignedCol === -1) {
        assignedCol = columnEnds.length
        columnEnds.push(block.endMinute)
      } else {
        columnEnds[assignedCol] = block.endMinute
      }
      assignments.push({ block, column: assignedCol })
    }

    const totalColumns = columnEnds.length
    const hasConflict = totalColumns > 1
    const widthPercent = 100 / totalColumns

    for (const item of assignments) {
      positioned.push({
        block: item.block,
        column: item.column,
        totalColumns,
        hasConflict,
        leftPercent: item.column * widthPercent,
        widthPercent,
      })
    }
  }

  return positioned
}
