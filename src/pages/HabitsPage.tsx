import { useMemo, useState } from 'react'
import { Archive, Flame, Plus, RefreshCw } from 'lucide-react'
import { ArchivedHabitsModal } from '@/components/habits/ArchivedHabitsModal'
import { HabitFormModal } from '@/components/habits/HabitFormModal'
import { HabitRow } from '@/components/habits/HabitRow'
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
import { shiftYmd } from '@/features/agenda/layout'
import {
  canToggleHabitDate,
  getRollingLocalDates,
  type Habit,
  type HabitFrequencyType,
} from '@/features/habits/streak'
import { getTodayYmdInTimeZone } from '@/features/tasks/taskUtils'
import { useAuth } from '@/hooks/useAuth'
import {
  useArchiveHabit,
  useCreateHabit,
  useHabitLogs,
  useHabits,
  useToggleHabitLog,
  useUnarchiveHabit,
  useUpdateHabit,
} from '@/hooks/useHabits'
import { useProfile } from '@/hooks/useProfile'

export function HabitsPage() {
  const { user } = useAuth()
  const profileQuery = useProfile(user?.id)
  const timeZone = profileQuery.data?.timezone ?? 'UTC'

  const [archivedModalOpen, setArchivedModalOpen] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null)
  const [archivingHabitId, setArchivingHabitId] = useState<string | null>(null)
  const [restoringHabitId, setRestoringHabitId] = useState<string | null>(null)

  const todayYmd = useMemo(
    () => getTodayYmdInTimeZone(timeZone),
    [timeZone],
  )
  const rollingDays = useMemo(
    () => getRollingLocalDates(todayYmd, 7, timeZone),
    [todayYmd, timeZone],
  )
  // Fetch trailing 365 days so both 30-day consistency and long streaks compute accurately
  const logStartLocalDate = useMemo(
    () => shiftYmd(todayYmd, -365, timeZone),
    [todayYmd, timeZone],
  )

  const activeHabitsQuery = useHabits(user?.id, false)
  const allHabitsQuery = useHabits(user?.id, true, {
    enabled: archivedModalOpen,
  })
  const logsQuery = useHabitLogs(user?.id, logStartLocalDate, todayYmd)

  const createHabitMutation = useCreateHabit(user?.id)
  const updateHabitMutation = useUpdateHabit(user?.id)
  const archiveHabitMutation = useArchiveHabit(user?.id)
  const unarchiveHabitMutation = useUnarchiveHabit(user?.id)
  const toggleLogMutation = useToggleHabitLog(user?.id)

  const completedDatesByHabitId = useMemo(() => {
    const map = new Map<string, Set<string>>()
    for (const log of logsQuery.data ?? []) {
      let set = map.get(log.habit_id)
      if (!set) {
        set = new Set<string>()
        map.set(log.habit_id, set)
      }
      set.add(log.log_date)
    }
    return map
  }, [logsQuery.data])

  const activeHabits = activeHabitsQuery.data ?? []
  const archivedHabits = useMemo(
    () => (allHabitsQuery.data ?? []).filter((h) => h.archived),
    [allHabitsQuery.data],
  )

  const openCreateModal = () => {
    createHabitMutation.reset()
    updateHabitMutation.reset()
    setEditingHabit(null)
    setModalOpen(true)
  }

  const openEditModal = (habit: Habit) => {
    createHabitMutation.reset()
    updateHabitMutation.reset()
    setEditingHabit(habit)
    setModalOpen(true)
  }

  const handleSubmitHabit = async (values: {
    title: string
    frequencyType: HabitFrequencyType
    scheduledDays: number[]
  }) => {
    if (editingHabit) {
      await updateHabitMutation.mutateAsync({
        habitId: editingHabit.id,
        input: values,
      })
    } else {
      await createHabitMutation.mutateAsync(values)
    }
    setModalOpen(false)
    setEditingHabit(null)
  }

  const handleToggleDate = (
    habitId: string,
    ymd: string,
    currentlyCompleted: boolean,
  ) => {
    if (!canToggleHabitDate(ymd, todayYmd, timeZone)) return
    toggleLogMutation.mutate({
      habitId,
      localDate: ymd,
      currentlyCompleted,
    })
  }

  const handleArchiveHabit = async (habit: Habit) => {
    setArchivingHabitId(habit.id)
    try {
      await archiveHabitMutation.mutateAsync(habit.id)
    } finally {
      setArchivingHabitId(null)
    }
  }

  const handleRestoreHabit = async (habitId: string) => {
    setRestoringHabitId(habitId)
    try {
      await unarchiveHabitMutation.mutateAsync(habitId)
    } finally {
      setRestoringHabitId(null)
    }
  }

  const isLoading =
    profileQuery.isLoading || activeHabitsQuery.isLoading || logsQuery.isLoading

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">Habits</h1>
            {!activeHabitsQuery.isLoading && (
              <Badge variant="secondary">{activeHabits.length} active</Badge>
            )}
          </div>
          <p className="text-sm text-[var(--text-muted)]">
            Build daily or weekday routines. Toggle today or up to 7 days back in {timeZone}.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              unarchiveHabitMutation.reset()
              setArchivedModalOpen(true)
            }}
          >
            <Archive className="h-4 w-4" aria-hidden="true" />
            Show Archived
          </Button>
          <Button type="button" onClick={openCreateModal}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Habit
          </Button>
        </div>
      </header>

      {toggleLogMutation.isError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--accent-danger)]/40 bg-[var(--accent-danger)]/10 px-4 py-3 text-xs text-[var(--accent-danger-text)]"
        >
          <span>
            {toggleLogMutation.error instanceof Error
              ? toggleLogMutation.error.message
              : 'Could not update habit log. Changes were rolled back.'}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => toggleLogMutation.reset()}
          >
            Dismiss
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading habits">
          {[0, 1, 2].map((i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="h-16 w-full rounded-lg" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : activeHabitsQuery.isError || logsQuery.isError ? (
        <Card>
          <CardHeader>
            <CardTitle>Unable to load habits</CardTitle>
            <CardDescription>
              {activeHabitsQuery.error instanceof Error
                ? activeHabitsQuery.error.message
                : logsQuery.error instanceof Error
                  ? logsQuery.error.message
                  : 'There was a problem loading your habit tracker.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              onClick={() => {
                void activeHabitsQuery.refetch()
                void logsQuery.refetch()
              }}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : activeHabits.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--accent-success)]">
              <Flame className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h2 className="text-base font-semibold">No active habits yet</h2>
              <p className="max-w-sm text-sm text-[var(--text-muted)]">
                Create a daily or weekday habit to track streaks and 30-day consistency.
              </p>
            </div>
            <Button type="button" onClick={openCreateModal} className="mt-1">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create First Habit
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {activeHabits.map((habit) => (
            <HabitRow
              key={habit.id}
              habit={habit}
              rollingDays={rollingDays}
              completedDates={
                completedDatesByHabitId.get(habit.id) ?? new Set<string>()
              }
              todayYmd={todayYmd}
              timeZone={timeZone}
              onToggleDate={handleToggleDate}
              onEdit={openEditModal}
              onArchiveToggle={handleArchiveHabit}
              isArchiving={archivingHabitId === habit.id}
            />
          ))}
        </div>
      )}

      <ArchivedHabitsModal
        open={archivedModalOpen}
        archivedHabits={archivedHabits}
        isLoading={allHabitsQuery.isLoading}
        isError={allHabitsQuery.isError}
        errorMessage={
          allHabitsQuery.error instanceof Error
            ? allHabitsQuery.error.message
            : null
        }
        restoringHabitId={restoringHabitId}
        restoreErrorMessage={
          unarchiveHabitMutation.error instanceof Error
            ? unarchiveHabitMutation.error.message
            : null
        }
        onClose={() => setArchivedModalOpen(false)}
        onRestore={handleRestoreHabit}
        onRetry={() => void allHabitsQuery.refetch()}
      />

      <HabitFormModal
        open={modalOpen}
        habit={editingHabit}
        isSubmitting={
          createHabitMutation.isPending || updateHabitMutation.isPending
        }
        errorMessage={
          editingHabit
            ? updateHabitMutation.error instanceof Error
              ? updateHabitMutation.error.message
              : null
            : createHabitMutation.error instanceof Error
              ? createHabitMutation.error.message
              : null
        }
        onClose={() => {
          setModalOpen(false)
          setEditingHabit(null)
        }}
        onSubmit={handleSubmitHabit}
      />
    </div>
  )
}
