import { Link } from 'react-router-dom'
import { CalendarClock, Check, Plus, RefreshCw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatMinuteOfDay } from '@/features/agenda/layout'
import type { TimelineBlockItem } from '@/features/dashboard/selectors'
import { cn } from '@/lib/utils'

interface TodaysTimelinePanelProps {
  items: readonly TimelineBlockItem[]
  currentMinuteOfDay: number
  isLoading: boolean
  isError: boolean
  errorMessage: string | null
  onAddBlock: () => void
  onEditBlock: (item: TimelineBlockItem) => void
  onRetry: () => void
}

export function TodaysTimelinePanel({
  items,
  currentMinuteOfDay,
  isLoading,
  isError,
  errorMessage,
  onAddBlock,
  onEditBlock,
  onRetry,
}: TodaysTimelinePanelProps) {
  const nowMarkerIndex = items.findIndex(
    (item) => item.startMinute > currentMinuteOfDay,
  )

  const renderNowLine = (key: string) => (
    <div
      key={key}
      aria-label={`Current time ${formatMinuteOfDay(currentMinuteOfDay)}`}
      className="flex items-center gap-2 py-1"
    >
      <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--accent-now)] shadow-sm" />
      <span className="text-[11px] font-semibold text-[var(--accent-now-text)]">
        Now · {formatMinuteOfDay(currentMinuteOfDay)}
      </span>
      <div className="h-[2px] flex-1 bg-[var(--accent-now)]/75" />
    </div>
  )

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pb-4">
        <div>
          <CardTitle className="text-base">Today&apos;s Timeline</CardTitle>
          <CardDescription>Chronological schedule &amp; live time</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="h-8 px-2.5 text-xs">
            <Link to="/app/agenda">Agenda</Link>
          </Button>
          <Button type="button" size="sm" onClick={onAddBlock} className="h-8">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Block
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex-1">
        {isLoading ? (
          <div className="space-y-2.5" aria-busy="true" aria-label="Loading today's timeline">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14 w-full rounded-xl" />
            ))}
          </div>
        ) : isError ? (
          <div className="space-y-3 rounded-xl border border-[var(--accent-danger)]/35 bg-[var(--accent-danger)]/10 p-4 text-xs text-[var(--accent-danger-text)]">
            <p>{errorMessage ?? 'Unable to load timeline blocks.'}</p>
            <Button type="button" size="sm" variant="outline" onClick={onRetry}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="space-y-4">
            {renderNowLine('now-empty')}
            <div className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-5 py-8 text-center">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--accent-primary)]">
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <p className="text-sm font-medium">Nothing scheduled today</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Protect focus time by adding a block to your timeline.
                </p>
              </div>
              <Button type="button" size="sm" variant="secondary" onClick={onAddBlock}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Schedule Block
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {items.map((item, idx) => {
              const showNowBefore = idx === nowMarkerIndex
              return (
                <div key={item.block.id} className="space-y-2">
                  {showNowBefore && renderNowLine(`now-before-${item.block.id}`)}
                  <button
                    type="button"
                    onClick={() => onEditBlock(item)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-xl border border-l-[3px] border-l-[var(--accent-primary)] px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
                      item.block.task_id
                        ? 'border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/10 hover:bg-[var(--accent-primary)]/16'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]',
                      item.isDoneLinked && 'opacity-60',
                    )}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      {item.isDoneLinked && (
                        <span
                          aria-hidden="true"
                          className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--accent-success)] text-white"
                        >
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            'truncate text-sm font-semibold text-[var(--text-primary)]',
                            item.isDoneLinked && 'line-through text-[var(--text-muted)]',
                          )}
                        >
                          {item.block.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          {formatMinuteOfDay(item.startMinute)} –{' '}
                          {formatMinuteOfDay(item.endMinute)}
                        </p>
                      </div>
                    </div>

                    <Badge variant="outline" className="shrink-0 text-[11px]">
                      {item.durationMinutes}m
                    </Badge>
                  </button>
                </div>
              )
            })}
            {nowMarkerIndex === -1 && renderNowLine('now-end')}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
