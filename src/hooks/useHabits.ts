import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Habit, HabitLog } from '@/features/habits/streak'
import {
  archiveHabit,
  createHabit,
  getHabitLogs,
  getHabits,
  toggleHabitLog,
  unarchiveHabit,
  updateHabit,
  type HabitInput,
} from '@/services/habits'

export const habitsRootKey = (userId: string | undefined) =>
  ['habits', userId] as const

export const habitsQueryKey = (
  userId: string | undefined,
  includeArchived: boolean,
) => ['habits', userId, includeArchived] as const

export const habitLogsRootKey = (userId: string | undefined) =>
  ['habitLogs', userId] as const

export const habitLogsQueryKey = (
  userId: string | undefined,
  startLocalDate: string,
  endLocalDate: string,
) => ['habitLogs', userId, startLocalDate, endLocalDate] as const

export function useHabits(
  userId: string | undefined,
  includeArchived: boolean = false,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: habitsQueryKey(userId, includeArchived),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return getHabits(userId, includeArchived)
    },
    enabled: Boolean(userId) && (options?.enabled ?? true),
  })
}

export function useHabitLogs(
  userId: string | undefined,
  startLocalDate: string,
  endLocalDate: string,
) {
  return useQuery({
    queryKey: habitLogsQueryKey(userId, startLocalDate, endLocalDate),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return getHabitLogs(userId, startLocalDate, endLocalDate)
    },
    enabled: Boolean(userId && startLocalDate && endLocalDate),
  })
}

export function useCreateHabit(userId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: HabitInput) => {
      if (!userId) throw new Error('Must be signed in to create a habit')
      return createHabit(userId, input)
    },
    onSuccess: (created) => {
      queryClient.setQueriesData<Habit[]>(
        { queryKey: habitsRootKey(userId) },
        (prev) => (prev ? [...prev, created] : [created]),
      )
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: habitsRootKey(userId) })
    },
  })
}

export function useUpdateHabit(userId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ habitId, input }: { habitId: string; input: HabitInput }) => {
      if (!userId) throw new Error('Must be signed in to update a habit')
      return updateHabit(userId, habitId, input)
    },
    onSuccess: (updated) => {
      queryClient.setQueriesData<Habit[]>(
        { queryKey: habitsRootKey(userId) },
        (prev) =>
          prev ? prev.map((h) => (h.id === updated.id ? updated : h)) : prev,
      )
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: habitsRootKey(userId) })
    },
  })
}

export function useArchiveHabit(userId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (habitId: string) => {
      if (!userId) throw new Error('Must be signed in to archive a habit')
      return archiveHabit(userId, habitId)
    },
    onSuccess: (archived) => {
      queryClient.setQueryData<Habit[]>(
        habitsQueryKey(userId, false),
        (prev) => (prev ? prev.filter((h) => h.id !== archived.id) : prev),
      )
      queryClient.setQueryData<Habit[]>(
        habitsQueryKey(userId, true),
        (prev) =>
          prev
            ? prev.map((h) => (h.id === archived.id ? archived : h))
            : prev,
      )
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: habitsRootKey(userId) })
    },
  })
}

export function useUnarchiveHabit(userId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (habitId: string) => {
      if (!userId) throw new Error('Must be signed in to unarchive a habit')
      return unarchiveHabit(userId, habitId)
    },
    onSuccess: (restored) => {
      queryClient.setQueryData<Habit[]>(
        habitsQueryKey(userId, true),
        (prev) =>
          prev
            ? prev.map((h) => (h.id === restored.id ? restored : h))
            : prev,
      )
      queryClient.setQueryData<Habit[]>(
        habitsQueryKey(userId, false),
        (prev) => {
          if (!prev) return [restored]
          const exists = prev.some((h) => h.id === restored.id)
          const next = exists
            ? prev.map((h) => (h.id === restored.id ? restored : h))
            : [...prev, restored]
          return next.sort((a, b) => a.created_at.localeCompare(b.created_at))
        },
      )
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: habitsRootKey(userId) })
    },
  })
}

export function useToggleHabitLog(userId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      habitId,
      localDate,
      currentlyCompleted,
    }: {
      habitId: string
      localDate: string
      currentlyCompleted: boolean
    }) => {
      if (!userId) throw new Error('Must be signed in to log a habit')
      return toggleHabitLog({
        userId,
        habitId,
        localDate,
        currentlyCompleted,
      })
    },
    onMutate: async ({ habitId, localDate, currentlyCompleted }) => {
      const rootKey = habitLogsRootKey(userId)
      await queryClient.cancelQueries({ queryKey: rootKey })
      const snapshots = queryClient.getQueriesData<HabitLog[]>({
        queryKey: rootKey,
      })

      for (const [queryKey] of snapshots) {
        queryClient.setQueryData<HabitLog[]>(queryKey, (prev) => {
          if (!prev) return prev
          if (currentlyCompleted) {
            return prev.filter(
              (log) =>
                !(log.habit_id === habitId && log.log_date === localDate),
            )
          }
          const alreadyExists = prev.some(
            (log) => log.habit_id === habitId && log.log_date === localDate,
          )
          if (alreadyExists) return prev
          const optimisticLog: HabitLog = {
            id: `optimistic-${habitId}-${localDate}`,
            user_id: userId ?? '',
            habit_id: habitId,
            log_date: localDate,
            completed_at: new Date().toISOString(),
          }
          return [optimisticLog, ...prev]
        })
      }

      return { snapshots }
    },
    onError: (_err, _vars, context) => {
      if (!context) return
      for (const [queryKey, data] of context.snapshots) {
        queryClient.setQueryData(queryKey, data)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: habitLogsRootKey(userId) })
    },
  })
}
