import { useEffect, useRef, useState } from 'react'
import { Check, GripHorizontal } from 'lucide-react'
import {
  formatMinuteOfDay,
  normalizeBlockMinutes,
  type MinuteBlock,
  type PositionedBlock,
} from '@/features/agenda/layout'
import { cn } from '@/lib/utils'
import type { AgendaBlock } from '@/services/timeBlocks'

export interface RenderableAgendaBlock extends MinuteBlock {
  raw: AgendaBlock
  ymd: string
}

interface TimeBlockCardProps {
  positioned: PositionedBlock<RenderableAgendaBlock>
  hourHeight: number
  isSelected: boolean
  enablePointerDrag: boolean
  onSelect: (block: RenderableAgendaBlock) => void
  onCommitRange: (
    block: RenderableAgendaBlock,
    nextStartMinute: number,
    nextEndMinute: number,
  ) => void
}

export function TimeBlockCard({
  positioned,
  hourHeight,
  isSelected,
  enablePointerDrag,
  onSelect,
  onCommitRange,
}: TimeBlockCardProps) {
  const { block, hasConflict, leftPercent, widthPercent } = positioned
  const isLinkedTaskDone = block.raw.task?.status === 'done'
  const minutesPerPx = 60 / hourHeight

  const [previewMinutes, setPreviewMinutes] = useState<{
    startMinute: number
    endMinute: number
  } | null>(null)

  const interactionRef = useRef<{
    type: 'move' | 'resize'
    startClientY: number
    originStart: number
    originEnd: number
    moved: boolean
    latestStart: number
    latestEnd: number
  } | null>(null)

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const state = interactionRef.current
      if (!state) return
      const deltaY = event.clientY - state.startClientY
      if (Math.abs(deltaY) > 4) {
        state.moved = true
      }
      const deltaMinutes = deltaY * minutesPerPx
      const normalized =
        state.type === 'move'
          ? normalizeBlockMinutes({
              startMinute: state.originStart + deltaMinutes,
              endMinute: state.originEnd + deltaMinutes,
              mode: 'move',
            })
          : normalizeBlockMinutes({
              startMinute: state.originStart,
              endMinute: state.originEnd + deltaMinutes,
              mode: 'resize',
            })

      state.latestStart = normalized.startMinute
      state.latestEnd = normalized.endMinute
      setPreviewMinutes(normalized)
    }

    const handlePointerUp = () => {
      const state = interactionRef.current
      if (!state) return
      interactionRef.current = null
      setPreviewMinutes(null)

      if (!state.moved) {
        onSelect(block)
        return
      }

      if (
        state.latestStart !== state.originStart ||
        state.latestEnd !== state.originEnd
      ) {
        onCommitRange(block, state.latestStart, state.latestEnd)
      }
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    window.addEventListener('pointercancel', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
      window.removeEventListener('pointercancel', handlePointerUp)
    }
  }, [block, minutesPerPx, onCommitRange, onSelect])

  const displayStart = previewMinutes?.startMinute ?? block.startMinute
  const displayEnd = previewMinutes?.endMinute ?? block.endMinute
  const durationMinutes = displayEnd - displayStart
  const topPx = (displayStart / 60) * hourHeight
  const heightPx = Math.max((durationMinutes / 60) * hourHeight, 22)
  const isCompact = heightPx < 40

  const startInteraction = (
    event: React.PointerEvent,
    type: 'move' | 'resize',
  ) => {
    if (!enablePointerDrag || event.button !== 0) return
    event.stopPropagation()
    interactionRef.current = {
      type,
      startClientY: event.clientY,
      originStart: block.startMinute,
      originEnd: block.endMinute,
      moved: false,
      latestStart: block.startMinute,
      latestEnd: block.endMinute,
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${block.raw.title}, ${formatMinuteOfDay(displayStart)} to ${formatMinuteOfDay(displayEnd)}${isLinkedTaskDone ? ', linked task completed' : ''}${hasConflict ? ', overlapping block' : ''}`}
      onPointerDown={(e) => startInteraction(e, 'move')}
      onClick={(e) => {
        e.stopPropagation()
        if (!enablePointerDrag) {
          onSelect(block)
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect(block)
        }
      }}
      style={{
        top: `${topPx}px`,
        height: `${heightPx}px`,
        left: `calc(${leftPercent}% + 2px)`,
        width: `calc(${widthPercent}% - 4px)`,
      }}
      className={cn(
        'group absolute z-10 flex select-none flex-col justify-between overflow-hidden rounded-lg border px-2 py-1 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
        enablePointerDrag ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer',
        hasConflict
          ? 'border-[var(--accent-warning)] bg-[var(--bg-elevated)] shadow-sm'
          : isSelected
            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/20'
            : block.raw.task_id
              ? 'border-[var(--accent-primary)]/45 border-l-[3px] border-l-[var(--accent-primary)] bg-[var(--accent-primary)]/12 hover:bg-[var(--accent-primary)]/18'
              : 'border-[var(--border-strong)] border-l-[3px] border-l-[var(--accent-primary)] bg-[var(--bg-elevated)]/90 hover:bg-[var(--bg-elevated)]',
        isLinkedTaskDone && 'opacity-60',
        previewMinutes && 'z-20 ring-2 ring-[var(--accent-primary)]',
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          {isLinkedTaskDone && (
            <span
              aria-hidden="true"
              className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-success)] text-white"
            >
              <Check className="h-2.5 w-2.5 stroke-[3]" />
            </span>
          )}
          <span
            className={cn(
              'truncate text-xs font-semibold leading-tight text-[var(--text-primary)]',
              isLinkedTaskDone && 'line-through text-[var(--text-muted)]',
            )}
          >
            {block.raw.title}
          </span>
        </div>

        {!isCompact && (
          <p className="mt-0.5 truncate text-[10px] font-medium text-[var(--text-muted)]">
            {formatMinuteOfDay(displayStart)} – {formatMinuteOfDay(displayEnd)}
          </p>
        )}
      </div>

      {enablePointerDrag && (
        <div
          aria-hidden="true"
          onPointerDown={(e) => startInteraction(e, 'resize')}
          className="flex h-2.5 w-full shrink-0 cursor-ns-resize items-center justify-center opacity-0 transition-opacity group-hover:opacity-100"
        >
          <GripHorizontal className="h-3 w-3 text-[var(--text-muted)]" />
        </div>
      )}
    </div>
  )
}
