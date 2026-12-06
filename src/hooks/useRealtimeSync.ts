import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { habitLogsRootKey, habitsRootKey } from '@/hooks/useHabits'
import { scheduledTaskCountsQueryKey, tasksQueryKey } from '@/hooks/useTasks'
import { timeBlocksRootKey } from '@/hooks/useTimeBlocks'
import {
  subscribeToUserRealtime,
  type RealtimeSyncTable,
} from '@/services/realtime'

/**
 * Subscribes once per authenticated session to user-scoped Realtime changes and
 * invalidates only the affected TanStack Query caches.
 */
export function useRealtimeSync(userId: string | undefined) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!userId) return

    const handleTableChange = (table: RealtimeSyncTable) => {
      switch (table) {
        case 'tasks':
          void queryClient.invalidateQueries({ queryKey: tasksQueryKey(userId) })
          void queryClient.invalidateQueries({
            queryKey: scheduledTaskCountsQueryKey(userId),
          })
          // Agenda blocks join linked task status/priority
          void queryClient.invalidateQueries({
            queryKey: timeBlocksRootKey(userId),
          })
          break
        case 'time_blocks':
          void queryClient.invalidateQueries({
            queryKey: timeBlocksRootKey(userId),
          })
          void queryClient.invalidateQueries({
            queryKey: scheduledTaskCountsQueryKey(userId),
          })
          break
        case 'habits':
          void queryClient.invalidateQueries({ queryKey: habitsRootKey(userId) })
          break
        case 'habit_logs':
          void queryClient.invalidateQueries({
            queryKey: habitLogsRootKey(userId),
          })
          break
      }
    }

    return subscribeToUserRealtime(userId, handleTableChange)
  }, [userId, queryClient])
}
