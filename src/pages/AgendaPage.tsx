import { useEffect, useMemo, useState } from 'react'
import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  RefreshCw,
} from 'lucide-react'
import {
  AgendaGrid,
  type BacklogDragPayload,
} from '@/components/agenda/AgendaGrid'
import {
  DesktopTaskBacklogSidebar,
  MobileScheduleDrawer,
} from '@/components/agenda/TaskBacklogDrawer'
import type { RenderableAgendaBlock } from '@/components/agenda/TimeBlockCard'
import { TimeBlockModal } from '@/components/agenda/TimeBlockModal'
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
import {
  formatDayHeader,
  getAgendaRange,
  localMinutesToUtcIsoRange,
  MAX_DAY_END_MINUTE,
  normalizeBlockMinutes,
  shiftYmd,
  utcIsoToLocalDateMinutes,
  type AgendaViewMode,
} from '@/features/agenda/layout'
import { getTodayYmdInTimeZone, type Task } from '@/features/tasks/taskUtils'
import { useAuth } from '@/hooks/useAuth'
import { useProfile } from '@/hooks/useProfile'
import { useScheduledTaskCounts, useTasks } from '@/hooks/useTasks'
import {
  useAgendaBlocks,
  useCreateTimeBlock,
  useDeleteTimeBlock,
  useUpdateTimeBlock,
} from '@/hooks/useTimeBlocks'
import { useUiStore } from '@/store/uiStore'

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true
    return window.matchMedia('(min-width: 1024px)').matches
  })

  useEffect(() => {
    const mql = window.matchMedia('(min-width: 1024px)')
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches)
    setIsDesktop(mql.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  return isDesktop
}

export function AgendaPage() {
  const { user } = useAuth()
  const isDesktop = useIsDesktop()
  const profileQuery = useProfile(user?.id)

  const timeZone = profileQuery.data?.timezone ?? 'UTC'
  const weekStartsOn = profileQuery.data?.week_starts_on ?? 1

  const [nowMs, setNowMs] = useState(() => Date.now())
  const [mobileScheduleOpen, setMobileScheduleOpen] = useState(false)
  const [mutationBannerError, setMutationBannerError] = useState<string | null>(
    null,
  )

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  const todayYmd = useMemo(
    () => getTodayYmdInTimeZone(timeZone, new Date(nowMs)),
    [timeZone, nowMs],
  )

  const currentMinuteOfDay = useMemo(
    () =>
      utcIsoToLocalDateMinutes(new Date(nowMs).toISOString(), timeZone)
        .minuteOfDay,
    [timeZone, nowMs],
  )

  const activeDate = useUiStore((s) => s.activeDate)
  const setActiveDate = useUiStore((s) => s.setActiveDate)
  const storedViewMode = useUiStore((s) => s.agendaViewMode)
  const setAgendaViewMode = useUiStore((s) => s.setAgendaViewMode)
  const backlogOpen = useUiStore((s) => s.agendaBacklogOpen)
  const setBacklogOpen = useUiStore((s) => s.setAgendaBacklogOpen)
  const selectedBlockId = useUiStore((s) => s.selectedBlockId)
  const blockEditor = useUiStore((s) => s.blockEditor)
  const openBlockEditor = useUiStore((s) => s.openBlockEditor)
  const closeBlockEditor = useUiStore((s) => s.closeBlockEditor)

  const viewMode: AgendaViewMode =
    storedViewMode ?? (isDesktop ? 'week' : 'day')
  const anchorYmd = activeDate || todayYmd

  const { days, rangeStartUtc, rangeEndUtc } = useMemo(
    () =>
      getAgendaRange({
        anchorYmd,
        viewMode,
        timeZone,
        weekStartsOn,
      }),
    [anchorYmd, viewMode, timeZone, weekStartsOn],
  )

  const blocksQuery = useAgendaBlocks(user?.id, rangeStartUtc, rangeEndUtc)
  const tasksQuery = useTasks(user?.id)
  const scheduledCountsQuery = useScheduledTaskCounts(user?.id)

  const createBlockMutation = useCreateTimeBlock(user?.id)
  const updateBlockMutation = useUpdateTimeBlock(user?.id)
  const deleteBlockMutation = useDeleteTimeBlock(user?.id)

  const unscheduledTasks = useMemo(() => {
    const counts = scheduledCountsQuery.data ?? {}
    return (tasksQuery.data ?? []).filter(
      (t) => t.status === 'todo' && !counts[t.id],
    )
  }, [tasksQuery.data, scheduledCountsQuery.data])

  const tasksById = useMemo(() => {
    const map = new Map<string, Task>()
    for (const task of tasksQuery.data ?? []) {
      map.set(task.id, task)
    }
    return map
  }, [tasksQuery.data])

  const blocksByDay = useMemo(() => {
    const map: Record<string, RenderableAgendaBlock[]> = {}
    for (const day of days) {
      map[day] = []
    }

    for (const raw of blocksQuery.data ?? []) {
      const startLocal = utcIsoToLocalDateMinutes(raw.start_at, timeZone)
      const endLocal = utcIsoToLocalDateMinutes(raw.end_at, timeZone)
      const dayBucket = map[startLocal.ymd]
      if (!dayBucket) continue

      const endMinute =
        endLocal.ymd === startLocal.ymd
          ? Math.max(startLocal.minuteOfDay + 15, endLocal.minuteOfDay)
          : MAX_DAY_END_MINUTE

      dayBucket.push({
        id: raw.id,
        ymd: startLocal.ymd,
        startMinute: startLocal.minuteOfDay,
        endMinute: Math.min(MAX_DAY_END_MINUTE, endMinute),
        raw,
      })
    }

    return map
  }, [blocksQuery.data, days, timeZone])

  const rangeLabel = useMemo(() => {
    if (days.length === 1) {
      const { weekday, dateLabel } = formatDayHeader(days[0], timeZone)
      return `${weekday}, ${dateLabel}`
    }
    const first = formatDayHeader(days[0], timeZone)
    const last = formatDayHeader(days[days.length - 1], timeZone)
    return `${first.dateLabel} – ${last.dateLabel}`
  }, [days, timeZone])

  const stepRange = (direction: -1 | 1) => {
    const delta = viewMode === 'week' ? direction * 7 : direction
    setActiveDate(shiftYmd(anchorYmd, delta, timeZone))
  }

  const handleSelectSlotRange = (
    ymd: string,
    startMinute: number,
    endMinute: number,
  ) => {
    createBlockMutation.reset()
    updateBlockMutation.reset()
    deleteBlockMutation.reset()
    openBlockEditor({
      mode: 'create',
      blockId: null,
      taskId: null,
      title: '',
      ymd,
      startMinute,
      endMinute,
    })
  }

  const handleSelectBlock = (block: RenderableAgendaBlock) => {
    createBlockMutation.reset()
    updateBlockMutation.reset()
    deleteBlockMutation.reset()
    openBlockEditor({
      mode: 'edit',
      blockId: block.id,
      taskId: block.raw.task_id,
      title: block.raw.title,
      ymd: block.ymd,
      startMinute: block.startMinute,
      endMinute: block.endMinute,
    })
  }

  const handleScheduleTask = (task: Task) => {
    createBlockMutation.reset()
    setMobileScheduleOpen(false)
    const defaultStart =
      anchorYmd === todayYmd
        ? normalizeBlockMinutes({
            startMinute: currentMinuteOfDay + 15,
            endMinute: currentMinuteOfDay + 45,
            mode: 'create',
          })
        : { startMinute: 9 * 60, endMinute: 9 * 60 + 30 }

    openBlockEditor({
      mode: 'create',
      blockId: null,
      taskId: task.id,
      title: task.title,
      ymd: anchorYmd,
      startMinute: defaultStart.startMinute,
      endMinute: defaultStart.endMinute,
    })
  }

  const handleDropTask = async (
    payload: BacklogDragPayload,
    ymd: string,
    startMinute: number,
  ) => {
    setMutationBannerError(null)
    const normalized = normalizeBlockMinutes({
      startMinute,
      endMinute: startMinute + 30,
      mode: 'create',
    })
    const utc = localMinutesToUtcIsoRange({
      ymd,
      startMinute: normalized.startMinute,
      endMinute: normalized.endMinute,
      timeZone,
    })
    const linked = tasksById.get(payload.taskId)

    try {
      await createBlockMutation.mutateAsync({
        title: payload.title,
        taskId: payload.taskId,
        startAtUtc: utc.startAtUtc,
        endAtUtc: utc.endAtUtc,
        linkedTask: linked
          ? {
              id: linked.id,
              status: linked.status,
              priority: linked.priority,
              category_id: linked.category_id,
            }
          : null,
      })
    } catch (err) {
      setMutationBannerError(
        err instanceof Error ? err.message : 'Unable to schedule task block.',
      )
    }
  }

  const handleCommitBlockRange = async (
    block: RenderableAgendaBlock,
    nextStartMinute: number,
    nextEndMinute: number,
  ) => {
    setMutationBannerError(null)
    const utc = localMinutesToUtcIsoRange({
      ymd: block.ymd,
      startMinute: nextStartMinute,
      endMinute: nextEndMinute,
      timeZone,
    })

    try {
      await updateBlockMutation.mutateAsync({
        blockId: block.id,
        input: {
          startAtUtc: utc.startAtUtc,
          endAtUtc: utc.endAtUtc,
        },
      })
    } catch (err) {
      setMutationBannerError(
        err instanceof Error
          ? err.message
          : 'Unable to reschedule block. Changes were rolled back.',
      )
    }
  }

  const handleModalSubmit = async (values: {
    title: string
    ymd: string
    startMinute: number
    endMinute: number
  }) => {
    if (!blockEditor) return
    const utc = localMinutesToUtcIsoRange({
      ymd: values.ymd,
      startMinute: values.startMinute,
      endMinute: values.endMinute,
      timeZone,
    })

    if (blockEditor.mode === 'edit' && blockEditor.blockId) {
      await updateBlockMutation.mutateAsync({
        blockId: blockEditor.blockId,
        input: {
          title: values.title,
          startAtUtc: utc.startAtUtc,
          endAtUtc: utc.endAtUtc,
        },
      })
    } else {
      const linked = blockEditor.taskId
        ? tasksById.get(blockEditor.taskId)
        : undefined
      await createBlockMutation.mutateAsync({
        title: values.title,
        taskId: blockEditor.taskId,
        startAtUtc: utc.startAtUtc,
        endAtUtc: utc.endAtUtc,
        linkedTask: linked
          ? {
              id: linked.id,
              status: linked.status,
              priority: linked.priority,
              category_id: linked.category_id,
            }
          : null,
      })
    }
    closeBlockEditor()
  }

  const handleModalDelete = async (blockId: string) => {
    await deleteBlockMutation.mutateAsync(blockId)
    closeBlockEditor()
  }

  const modalError =
    createBlockMutation.error instanceof Error
      ? createBlockMutation.error.message
      : updateBlockMutation.error instanceof Error
        ? updateBlockMutation.error.message
        : deleteBlockMutation.error instanceof Error
          ? deleteBlockMutation.error.message
          : null

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">Agenda</h1>
            <Badge variant="secondary">{timeZone}</Badge>
          </div>
          <p className="text-sm text-[var(--text-muted)]">{rangeLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Date Navigator */}
          <div className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => stepRange(-1)}
              aria-label={viewMode === 'week' ? 'Previous week' : 'Previous day'}
              className="h-8 w-8"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setActiveDate(todayYmd)}
              className="h-8 px-2.5 text-xs"
            >
              Today
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => stepRange(1)}
              aria-label={viewMode === 'week' ? 'Next week' : 'Next day'}
              className="h-8 w-8"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          {/* Day / Week Switcher */}
          <div
            role="group"
            aria-label="Agenda view mode"
            className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5"
          >
            {(
              [
                ['day', 'Day'],
                ['week', 'Week'],
              ] as const
            ).map(([mode, label]) => {
              const active = viewMode === mode
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setAgendaViewMode(mode)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>

          {/* Desktop Backlog Toggle */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setBacklogOpen(!backlogOpen)}
            className="hidden lg:inline-flex"
          >
            {backlogOpen ? (
              <PanelRightClose className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelRightOpen className="h-4 w-4" aria-hidden="true" />
            )}
            Backlog ({unscheduledTasks.length})
          </Button>

          {/* Mobile Schedule Task Button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMobileScheduleOpen(true)}
            className="lg:hidden"
          >
            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            Schedule ({unscheduledTasks.length})
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => handleSelectSlotRange(anchorYmd, 9 * 60, 9 * 60 + 30)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Block
          </Button>
        </div>
      </header>

      {mutationBannerError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--accent-danger)]/40 bg-[var(--accent-danger)]/10 px-4 py-3 text-xs text-[var(--accent-danger-text)]"
        >
          <span>{mutationBannerError}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setMutationBannerError(null)}
          >
            Dismiss
          </Button>
        </div>
      )}

      {profileQuery.isLoading || blocksQuery.isLoading ? (
        <div
          aria-busy="true"
          aria-label="Loading agenda"
          className="grid gap-4 lg:grid-cols-[1fr_288px]"
        >
          <Skeleton className="h-[540px] w-full rounded-xl" />
          <Skeleton className="hidden h-[540px] w-full rounded-xl lg:block" />
        </div>
      ) : blocksQuery.isError ? (
        <Card>
          <CardHeader>
            <CardTitle>Unable to load agenda</CardTitle>
            <CardDescription>
              {blocksQuery.error instanceof Error
                ? blocksQuery.error.message
                : 'There was a problem loading your scheduled blocks.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button type="button" onClick={() => void blocksQuery.refetch()}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <AgendaGrid
              days={days}
              todayYmd={todayYmd}
              currentMinuteOfDay={currentMinuteOfDay}
              timeZone={timeZone}
              blocksByDay={blocksByDay}
              selectedBlockId={selectedBlockId}
              enablePointerDrag={isDesktop}
              onSelectSlotRange={handleSelectSlotRange}
              onSelectBlock={handleSelectBlock}
              onCommitBlockRange={handleCommitBlockRange}
              onDropTask={handleDropTask}
            />
          </div>

          {backlogOpen && (
            <DesktopTaskBacklogSidebar
              tasks={unscheduledTasks}
              isLoading={tasksQuery.isLoading || scheduledCountsQuery.isLoading}
              isError={tasksQuery.isError || scheduledCountsQuery.isError}
              onScheduleTask={handleScheduleTask}
              onRetry={() => {
                void tasksQuery.refetch()
                void scheduledCountsQuery.refetch()
              }}
              onClose={() => setBacklogOpen(false)}
            />
          )}
        </div>
      )}

      <MobileScheduleDrawer
        open={mobileScheduleOpen}
        tasks={unscheduledTasks}
        isLoading={tasksQuery.isLoading || scheduledCountsQuery.isLoading}
        isError={tasksQuery.isError || scheduledCountsQuery.isError}
        onScheduleTask={handleScheduleTask}
        onRetry={() => {
          void tasksQuery.refetch()
          void scheduledCountsQuery.refetch()
        }}
        onClose={() => setMobileScheduleOpen(false)}
      />

      <TimeBlockModal
        editor={blockEditor}
        isSubmitting={createBlockMutation.isPending || updateBlockMutation.isPending}
        isDeleting={deleteBlockMutation.isPending}
        errorMessage={modalError}
        onClose={closeBlockEditor}
        onSubmit={handleModalSubmit}
        onDelete={handleModalDelete}
      />
    </div>
  )
}
