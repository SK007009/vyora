import { useEffect, useMemo, useState } from 'react'
import { TimeBlockModal } from '@/components/agenda/TimeBlockModal'
import { DailyProgressStrip } from '@/components/dashboard/DailyProgressStrip'
import { TodaysHabitsPanel } from '@/components/dashboard/TodaysHabitsPanel'
import { TodaysPrioritiesPanel } from '@/components/dashboard/TodaysPrioritiesPanel'
import { TodaysTimelinePanel } from '@/components/dashboard/TodaysTimelinePanel'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  formatDayHeader,
  getAgendaRange,
  localMinutesToUtcIsoRange,
  normalizeBlockMinutes,
  shiftYmd,
  utcIsoToLocalDateMinutes,
} from '@/features/agenda/layout'
import {
  selectDailyProgress,
  selectTodaysHabits,
  selectTodaysPriorities,
  selectTodaysTimeline,
  type TimelineBlockItem,
} from '@/features/dashboard/selectors'
import {
  getTodayYmdInTimeZone,
  type Category,
  type Task,
} from '@/features/tasks/taskUtils'
import { useAuth } from '@/hooks/useAuth'
import { useCategories } from '@/hooks/useCategories'
import {
  useHabitLogs,
  useHabits,
  useToggleHabitLog,
} from '@/hooks/useHabits'
import { useProfile } from '@/hooks/useProfile'
import { useTasks, useToggleTaskStatus } from '@/hooks/useTasks'
import {
  useAgendaBlocks,
  useCreateTimeBlock,
  useDeleteTimeBlock,
  useUpdateTimeBlock,
} from '@/hooks/useTimeBlocks'
import type { BlockEditorState } from '@/store/uiStore'

export function DashboardPage() {
  const { user } = useAuth()
  const profileQuery = useProfile(user?.id)
  const timeZone = profileQuery.data?.timezone ?? 'UTC'

  const [nowMs, setNowMs] = useState(() => Date.now())
  const [blockEditor, setBlockEditor] = useState<BlockEditorState | null>(null)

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

  const { rangeStartUtc, rangeEndUtc } = useMemo(
    () =>
      getAgendaRange({
        anchorYmd: todayYmd,
        viewMode: 'day',
        timeZone,
        weekStartsOn: profileQuery.data?.week_starts_on ?? 1,
      }),
    [todayYmd, timeZone, profileQuery.data?.week_starts_on],
  )
  const habitLogsStartYmd = useMemo(
    () => shiftYmd(todayYmd, -365, timeZone),
    [todayYmd, timeZone],
  )

  const tasksQuery = useTasks(user?.id)
  const categoriesQuery = useCategories(user?.id)
  const blocksQuery = useAgendaBlocks(user?.id, rangeStartUtc, rangeEndUtc)
  const habitsQuery = useHabits(user?.id, false)
  const habitLogsQuery = useHabitLogs(user?.id, habitLogsStartYmd, todayYmd)

  const toggleTaskMutation = useToggleTaskStatus(user?.id)
  const toggleHabitMutation = useToggleHabitLog(user?.id)
  const createBlockMutation = useCreateTimeBlock(user?.id)
  const updateBlockMutation = useUpdateTimeBlock(user?.id)
  const deleteBlockMutation = useDeleteTimeBlock(user?.id)

  const categoriesById = useMemo(() => {
    const map = new Map<string, Category>()
    for (const c of categoriesQuery.data ?? []) {
      map.set(c.id, c)
    }
    return map
  }, [categoriesQuery.data])

  const todaysTimeline = useMemo(
    () =>
      selectTodaysTimeline({
        blocks: blocksQuery.data ?? [],
        todayYmd,
        timeZone,
      }),
    [blocksQuery.data, todayYmd, timeZone],
  )

  const todaysPriorities = useMemo(
    () =>
      selectTodaysPriorities({
        tasks: tasksQuery.data ?? [],
        todayYmd,
        limit: 5,
      }),
    [tasksQuery.data, todayYmd],
  )

  const todaysHabits = useMemo(
    () =>
      selectTodaysHabits({
        habits: habitsQuery.data ?? [],
        logs: habitLogsQuery.data ?? [],
        todayYmd,
        timeZone,
      }),
    [habitsQuery.data, habitLogsQuery.data, todayYmd, timeZone],
  )

  const progressMetrics = useMemo(
    () =>
      selectDailyProgress({
        tasks: tasksQuery.data ?? [],
        todaysHabits,
        todaysTimeline,
        todayYmd,
        timeZone,
      }),
    [tasksQuery.data, todaysHabits, todaysTimeline, todayYmd, timeZone],
  )

  const todayHeader = useMemo(
    () => formatDayHeader(todayYmd, timeZone),
    [todayYmd, timeZone],
  )

  const greetingName = profileQuery.data?.display_name?.trim()

  const handleOpenAddBlock = () => {
    createBlockMutation.reset()
    updateBlockMutation.reset()
    deleteBlockMutation.reset()
    const normalized = normalizeBlockMinutes({
      startMinute: currentMinuteOfDay + 15,
      endMinute: currentMinuteOfDay + 45,
      mode: 'create',
    })
    setBlockEditor({
      open: true,
      mode: 'create',
      blockId: null,
      taskId: null,
      title: '',
      ymd: todayYmd,
      startMinute: normalized.startMinute,
      endMinute: normalized.endMinute,
    })
  }

  const handleOpenEditBlock = (item: TimelineBlockItem) => {
    createBlockMutation.reset()
    updateBlockMutation.reset()
    deleteBlockMutation.reset()
    setBlockEditor({
      open: true,
      mode: 'edit',
      blockId: item.block.id,
      taskId: item.block.task_id,
      title: item.block.title,
      ymd: todayYmd,
      startMinute: item.startMinute,
      endMinute: Math.max(item.startMinute + 15, item.endMinute),
    })
  }

  const handleBlockModalSubmit = async (values: {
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
      await createBlockMutation.mutateAsync({
        title: values.title,
        startAtUtc: utc.startAtUtc,
        endAtUtc: utc.endAtUtc,
      })
    }
    setBlockEditor(null)
  }

  const handleBlockModalDelete = async (blockId: string) => {
    await deleteBlockMutation.mutateAsync(blockId)
    setBlockEditor(null)
  }

  const handleToggleTask = (task: Task) => {
    toggleTaskMutation.mutate({
      taskId: task.id,
      nextStatus: task.status === 'done' ? 'todo' : 'done',
    })
  }

  const handleToggleHabitToday = (
    habitId: string,
    currentlyCompleted: boolean,
  ) => {
    toggleHabitMutation.mutate({
      habitId,
      localDate: todayYmd,
      currentlyCompleted,
    })
  }

  const progressLoading =
    profileQuery.isLoading ||
    tasksQuery.isLoading ||
    blocksQuery.isLoading ||
    habitsQuery.isLoading ||
    habitLogsQuery.isLoading

  const mutationError =
    toggleTaskMutation.error instanceof Error
      ? toggleTaskMutation.error.message
      : toggleHabitMutation.error instanceof Error
        ? toggleHabitMutation.error.message
        : null

  const blockModalError =
    createBlockMutation.error instanceof Error
      ? createBlockMutation.error.message
      : updateBlockMutation.error instanceof Error
        ? updateBlockMutation.error.message
        : deleteBlockMutation.error instanceof Error
          ? deleteBlockMutation.error.message
          : null

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">
              {greetingName ? `Today · ${greetingName}` : "Today's Command"}
            </h1>
            <Badge variant="secondary">
              {todayHeader.weekday}, {todayHeader.dateLabel}
            </Badge>
          </div>
          <p className="text-sm text-[var(--text-muted)]">
            Your timeline, top priorities, and habits synced in real time ({timeZone}).
          </p>
        </div>
      </header>

      {mutationError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--accent-danger)]/40 bg-[var(--accent-danger)]/10 px-4 py-3 text-xs text-[var(--accent-danger-text)]"
        >
          <span>{mutationError}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              toggleTaskMutation.reset()
              toggleHabitMutation.reset()
            }}
          >
            Dismiss
          </Button>
        </div>
      )}

      {/* 1. Daily Progress Strip */}
      <DailyProgressStrip metrics={progressMetrics} isLoading={progressLoading} />

      {/* Main Responsive Grid: Multi-column on Desktop (>=1024px), Stacked on Mobile */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 2. Today's Timeline */}
        <div className="lg:col-span-5">
          <TodaysTimelinePanel
            items={todaysTimeline}
            currentMinuteOfDay={currentMinuteOfDay}
            isLoading={profileQuery.isLoading || blocksQuery.isLoading}
            isError={blocksQuery.isError}
            errorMessage={
              blocksQuery.error instanceof Error
                ? blocksQuery.error.message
                : null
            }
            onAddBlock={handleOpenAddBlock}
            onEditBlock={handleOpenEditBlock}
            onRetry={() => void blocksQuery.refetch()}
          />
        </div>

        {/* 3. Today's Priorities + 4. Today's Habits */}
        <div className="space-y-6 lg:col-span-7">
          <TodaysPrioritiesPanel
            items={todaysPriorities.items}
            totalCount={todaysPriorities.totalCount}
            categoriesById={categoriesById}
            isLoading={profileQuery.isLoading || tasksQuery.isLoading}
            isError={tasksQuery.isError}
            errorMessage={
              tasksQuery.error instanceof Error ? tasksQuery.error.message : null
            }
            onToggleTask={handleToggleTask}
            onRetry={() => void tasksQuery.refetch()}
          />

          <TodaysHabitsPanel
            items={todaysHabits}
            isLoading={
              profileQuery.isLoading ||
              habitsQuery.isLoading ||
              habitLogsQuery.isLoading
            }
            isError={habitsQuery.isError || habitLogsQuery.isError}
            errorMessage={
              habitsQuery.error instanceof Error
                ? habitsQuery.error.message
                : habitLogsQuery.error instanceof Error
                  ? habitLogsQuery.error.message
                  : null
            }
            onToggleHabitToday={handleToggleHabitToday}
            onRetry={() => {
              void habitsQuery.refetch()
              void habitLogsQuery.refetch()
            }}
          />
        </div>
      </div>

      <TimeBlockModal
        editor={blockEditor}
        isSubmitting={
          createBlockMutation.isPending || updateBlockMutation.isPending
        }
        isDeleting={deleteBlockMutation.isPending}
        errorMessage={blockModalError}
        onClose={() => setBlockEditor(null)}
        onSubmit={handleBlockModalSubmit}
        onDelete={handleBlockModalDelete}
      />
    </div>
  )
}
