import { useEffect, useMemo, useRef, useState } from 'react'
import {
  computeDayOverlapLayout,
  formatDayHeader,
  formatMinuteOfDay,
  normalizeBlockMinutes,
  snapTo15Minutes,
} from '@/features/agenda/layout'
import { cn } from '@/lib/utils'
import {
  TimeBlockCard,
  type RenderableAgendaBlock,
} from '@/components/agenda/TimeBlockCard'

export const HOUR_HEIGHT = 56 // 24h * 56px = 1344px; 15m = 14px
const HOURS = Array.from({ length: 24 }, (_, i) => i)

export interface BacklogDragPayload {
  taskId: string
  title: string
}

interface AgendaGridProps {
  days: readonly string[]
  todayYmd: string
  currentMinuteOfDay: number
  timeZone: string
  blocksByDay: Record<string, RenderableAgendaBlock[]>
  selectedBlockId: string | null
  enablePointerDrag: boolean
  onSelectSlotRange: (ymd: string, startMinute: number, endMinute: number) => void
  onSelectBlock: (block: RenderableAgendaBlock) => void
  onCommitBlockRange: (
    block: RenderableAgendaBlock,
    nextStartMinute: number,
    nextEndMinute: number,
  ) => void
  onDropTask: (payload: BacklogDragPayload, ymd: string, startMinute: number) => void
}

export function AgendaGrid({
  days,
  todayYmd,
  currentMinuteOfDay,
  timeZone,
  blocksByDay,
  selectedBlockId,
  enablePointerDrag,
  onSelectSlotRange,
  onSelectBlock,
  onCommitBlockRange,
  onDropTask,
}: AgendaGridProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const hasAutoScrolledRef = useRef(false)

  const [dragCreate, setDragCreate] = useState<{
    ymd: string
    anchorMinute: number
    currentMinute: number
  } | null>(null)

  const [dropHover, setDropHover] = useState<{
    ymd: string
    startMinute: number
  } | null>(null)

  // Scroll to 06:00 on initial mount so 06:00-23:00 is immediately visible.
  useEffect(() => {
    const el = scrollContainerRef.current
    if (!el || hasAutoScrolledRef.current) return
    hasAutoScrolledRef.current = true
    el.scrollTop = Math.max(0, 6 * HOUR_HEIGHT - 12)
  }, [])

  const positionedByDay = useMemo(() => {
    const map: Record<string, ReturnType<typeof computeDayOverlapLayout<RenderableAgendaBlock>>> = {}
    for (const ymd of days) {
      map[ymd] = computeDayOverlapLayout(blocksByDay[ymd] ?? [])
    }
    return map
  }, [days, blocksByDay])

  const getMinuteFromPointerY = (
    clientY: number,
    columnElement: HTMLElement,
  ): number => {
    const rect = columnElement.getBoundingClientRect()
    const offsetY = Math.max(0, Math.min(rect.height, clientY - rect.top))
    return (offsetY / HOUR_HEIGHT) * 60
  }

  useEffect(() => {
    if (!dragCreate) return

    const onPointerUp = () => {
      const start = Math.min(dragCreate.anchorMinute, dragCreate.currentMinute)
      const rawEnd = Math.max(dragCreate.anchorMinute, dragCreate.currentMinute)
      const isSimpleClick = Math.abs(rawEnd - start) < 15
      const normalized = normalizeBlockMinutes({
        startMinute: start,
        endMinute: isSimpleClick ? start + 30 : rawEnd,
        mode: 'create',
      })
      setDragCreate(null)
      onSelectSlotRange(
        dragCreate.ymd,
        normalized.startMinute,
        normalized.endMinute,
      )
    }

    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    return () => {
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
    }
  }, [dragCreate, onSelectSlotRange])

  const currentTimeTopPx = (currentMinuteOfDay / 60) * HOUR_HEIGHT
  const isSingleDay = days.length === 1

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      {/* Unified Scrollable Container (keeps sticky headers aligned with Week horizontal scroll) */}
      <div
        ref={scrollContainerRef}
        className="max-h-[72vh] overflow-auto"
      >
        <div
          className={cn(
            'sticky top-0 z-30 grid min-w-full border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]',
            isSingleDay ? 'grid-cols-[56px_1fr]' : 'grid-cols-[56px_repeat(7,minmax(120px,1fr))]',
          )}
        >
          <div className="border-r border-[var(--border-subtle)] px-2 py-2.5 text-right text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Time
          </div>
          {days.map((ymd) => {
            const { weekday, dateLabel } = formatDayHeader(ymd, timeZone)
            const isToday = ymd === todayYmd
            return (
              <div
                key={ymd}
                className={cn(
                  'flex items-center justify-center gap-1.5 border-r border-[var(--border-subtle)] px-2 py-2.5 text-xs font-medium last:border-r-0',
                  isToday && 'bg-[var(--accent-primary)]/10',
                )}
              >
                <span className="text-[var(--text-muted)]">{weekday}</span>
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 font-semibold',
                    isToday
                      ? 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary-text)]'
                      : 'text-[var(--text-primary)]',
                  )}
                >
                  {dateLabel}
                </span>
              </div>
            )
          })}
        </div>

        <div
          style={{ height: `${24 * HOUR_HEIGHT}px` }}
          className={cn(
            'relative grid min-w-full',
            isSingleDay
              ? 'grid-cols-[56px_1fr]'
              : 'grid-cols-[56px_repeat(7,minmax(120px,1fr))]',
          )}
        >
          {/* Left Hour Gutter */}
          <div className="relative border-r border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40">
            {HOURS.map((hour) => (
              <div
                key={hour}
                style={{ height: `${HOUR_HEIGHT}px` }}
                className="relative pr-2 text-right"
              >
                <span className="relative -top-2 text-[11px] font-medium text-[var(--text-muted)]">
                  {String(hour).padStart(2, '0')}:00
                </span>
              </div>
            ))}
          </div>

          {/* Day Columns */}
          {days.map((ymd) => {
            const isToday = ymd === todayYmd
            const positionedBlocks = positionedByDay[ymd] ?? []

            let draftRange: { startMinute: number; endMinute: number } | null = null
            if (dragCreate && dragCreate.ymd === ymd) {
              const s = Math.min(dragCreate.anchorMinute, dragCreate.currentMinute)
              const e = Math.max(dragCreate.anchorMinute, dragCreate.currentMinute)
              draftRange = normalizeBlockMinutes({
                startMinute: s,
                endMinute: Math.abs(e - s) < 15 ? s + 30 : e,
                mode: 'create',
              })
            }

            return (
              <div
                key={ymd}
                onPointerDown={(e) => {
                  if (e.button !== 0) return
                  const rawMin = snapTo15Minutes(
                    getMinuteFromPointerY(e.clientY, e.currentTarget),
                  )
                  if (!enablePointerDrag) {
                    const normalized = normalizeBlockMinutes({
                      startMinute: rawMin,
                      endMinute: rawMin + 30,
                      mode: 'create',
                    })
                    onSelectSlotRange(
                      ymd,
                      normalized.startMinute,
                      normalized.endMinute,
                    )
                    return
                  }
                  setDragCreate({
                    ymd,
                    anchorMinute: rawMin,
                    currentMinute: rawMin,
                  })
                }}
                onPointerMove={(e) => {
                  if (!dragCreate || dragCreate.ymd !== ymd) return
                  const nextMin = snapTo15Minutes(
                    getMinuteFromPointerY(e.clientY, e.currentTarget),
                  )
                  setDragCreate((prev) =>
                    prev ? { ...prev, currentMinute: nextMin } : null,
                  )
                }}
                onDragOver={(e) => {
                  e.preventDefault()
                  e.dataTransfer.dropEffect = 'copy'
                  const minute = snapTo15Minutes(
                    getMinuteFromPointerY(e.clientY, e.currentTarget),
                  )
                  const normalized = normalizeBlockMinutes({
                    startMinute: minute,
                    endMinute: minute + 30,
                    mode: 'create',
                  })
                  setDropHover({ ymd, startMinute: normalized.startMinute })
                }}
                onDragLeave={() => {
                  setDropHover((prev) => (prev?.ymd === ymd ? null : prev))
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  setDropHover(null)
                  const rawJson = e.dataTransfer.getData('application/vyora-task')
                  if (!rawJson) return
                  try {
                    const payload = JSON.parse(rawJson) as BacklogDragPayload
                    if (!payload.taskId || !payload.title) return
                    const minute = snapTo15Minutes(
                      getMinuteFromPointerY(e.clientY, e.currentTarget),
                    )
                    const normalized = normalizeBlockMinutes({
                      startMinute: minute,
                      endMinute: minute + 30,
                      mode: 'create',
                    })
                    onDropTask(payload, ymd, normalized.startMinute)
                  } catch {
                    // Ignore invalid drag payload
                  }
                }}
                className={cn(
                  'relative border-r border-[var(--border-subtle)] last:border-r-0',
                  isToday && 'bg-[var(--accent-primary)]/[0.03]',
                )}
              >
                {/* Hour & half-hour grid lines */}
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    style={{ height: `${HOUR_HEIGHT}px` }}
                    className="pointer-events-none border-b border-[var(--border-subtle)]/70"
                  >
                    <div className="h-1/2 border-b border-dashed border-[var(--border-subtle)]/30" />
                  </div>
                ))}

                {/* Live Current-Time Coral-Red Indicator */}
                {isToday && (
                  <div
                    aria-label={`Current time ${formatMinuteOfDay(currentMinuteOfDay)}`}
                    style={{ top: `${currentTimeTopPx}px` }}
                    className="pointer-events-none absolute inset-x-0 z-30 flex items-center"
                  >
                    <span className="-ml-1.5 h-2.5 w-2.5 rounded-full bg-[var(--accent-now)] shadow-sm" />
                    <div className="h-[2px] flex-1 bg-[var(--accent-now)]" />
                  </div>
                )}

                {/* Drag-to-Create Preview */}
                {draftRange && (
                  <div
                    style={{
                      top: `${(draftRange.startMinute / 60) * HOUR_HEIGHT}px`,
                      height: `${Math.max(((draftRange.endMinute - draftRange.startMinute) / 60) * HOUR_HEIGHT, 22)}px`,
                    }}
                    className="pointer-events-none absolute inset-x-1 z-20 rounded-lg border-2 border-dashed border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 px-2 py-1 text-[11px] font-medium text-[var(--accent-primary-text)]"
                  >
                    {formatMinuteOfDay(draftRange.startMinute)} –{' '}
                    {formatMinuteOfDay(draftRange.endMinute)}
                  </div>
                )}

                {/* Backlog Drag-Over Preview */}
                {dropHover && dropHover.ymd === ymd && (
                  <div
                    style={{
                      top: `${(dropHover.startMinute / 60) * HOUR_HEIGHT}px`,
                      height: `${(30 / 60) * HOUR_HEIGHT}px`,
                    }}
                    className="pointer-events-none absolute inset-x-1 z-20 rounded-lg border-2 border-dashed border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 px-2 py-1 text-[11px] font-medium text-[var(--accent-primary-text)]"
                  >
                    Drop to schedule 30m at {formatMinuteOfDay(dropHover.startMinute)}
                  </div>
                )}

                {/* Positioned Time Blocks */}
                {positionedBlocks.map((positioned) => (
                  <TimeBlockCard
                    key={positioned.block.id}
                    positioned={positioned}
                    hourHeight={HOUR_HEIGHT}
                    isSelected={selectedBlockId === positioned.block.id}
                    enablePointerDrag={enablePointerDrag}
                    onSelect={onSelectBlock}
                    onCommitRange={onCommitBlockRange}
                  />
                ))}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
