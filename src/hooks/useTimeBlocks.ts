import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { scheduledTaskCountsQueryKey } from '@/hooks/useTasks'
import {
  createTimeBlock,
  deleteTimeBlock,
  getAgendaBlocks,
  updateTimeBlock,
  type AgendaBlock,
  type CreateTimeBlockInput,
  type UpdateTimeBlockInput,
} from '@/services/timeBlocks'

export const timeBlocksRootKey = (userId: string | undefined) =>
  ['timeBlocks', userId] as const

export const agendaBlocksQueryKey = (
  userId: string | undefined,
  rangeStartUtc: string,
  rangeEndUtc: string,
) => ['timeBlocks', userId, rangeStartUtc, rangeEndUtc] as const

export function useAgendaBlocks(
  userId: string | undefined,
  rangeStartUtc: string,
  rangeEndUtc: string,
) {
  return useQuery({
    queryKey: agendaBlocksQueryKey(userId, rangeStartUtc, rangeEndUtc),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return getAgendaBlocks(userId, rangeStartUtc, rangeEndUtc)
    },
    enabled: Boolean(userId && rangeStartUtc && rangeEndUtc),
  })
}

export function useCreateTimeBlock(userId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateTimeBlockInput) => {
      if (!userId) throw new Error('Must be signed in to create a time block')
      return createTimeBlock(userId, input)
    },
    onMutate: async (input) => {
      const rootKey = timeBlocksRootKey(userId)
      await queryClient.cancelQueries({ queryKey: rootKey })
      const snapshots = queryClient.getQueriesData<AgendaBlock[]>({
        queryKey: rootKey,
      })

      const tempBlock: AgendaBlock = {
        id: `optimistic-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        user_id: userId ?? '',
        task_id: input.taskId ?? null,
        title: input.title.trim(),
        start_at: input.startAtUtc,
        end_at: input.endAtUtc,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        task: input.linkedTask ?? null,
      }

      for (const [queryKey, existing] of snapshots) {
        if (!existing) continue
        const rangeStart = queryKey[2] as string | undefined
        const rangeEnd = queryKey[3] as string | undefined
        if (
          rangeStart &&
          rangeEnd &&
          !(input.startAtUtc < rangeEnd && input.endAtUtc > rangeStart)
        ) {
          continue
        }
        queryClient.setQueryData<AgendaBlock[]>(queryKey, (prev) =>
          prev
            ? [...prev, tempBlock].sort((a, b) =>
                a.start_at.localeCompare(b.start_at),
              )
            : [tempBlock],
        )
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
      void queryClient.invalidateQueries({ queryKey: timeBlocksRootKey(userId) })
      void queryClient.invalidateQueries({
        queryKey: scheduledTaskCountsQueryKey(userId),
      })
    },
  })
}

export function useUpdateTimeBlock(userId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      blockId,
      input,
    }: {
      blockId: string
      input: UpdateTimeBlockInput
    }) => {
      if (!userId) throw new Error('Must be signed in to update a time block')
      return updateTimeBlock(userId, blockId, input)
    },
    onMutate: async ({ blockId, input }) => {
      const rootKey = timeBlocksRootKey(userId)
      await queryClient.cancelQueries({ queryKey: rootKey })
      const snapshots = queryClient.getQueriesData<AgendaBlock[]>({
        queryKey: rootKey,
      })

      for (const [queryKey] of snapshots) {
        queryClient.setQueryData<AgendaBlock[]>(queryKey, (prev) =>
          prev
            ? prev
                .map((block) =>
                  block.id === blockId
                    ? {
                        ...block,
                        title: input.title?.trim() ?? block.title,
                        start_at: input.startAtUtc ?? block.start_at,
                        end_at: input.endAtUtc ?? block.end_at,
                      }
                    : block,
                )
                .sort((a, b) => a.start_at.localeCompare(b.start_at))
            : prev,
        )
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
      void queryClient.invalidateQueries({ queryKey: timeBlocksRootKey(userId) })
    },
  })
}

export function useDeleteTimeBlock(userId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (blockId: string) => {
      if (!userId) throw new Error('Must be signed in to delete a time block')
      return deleteTimeBlock(userId, blockId)
    },
    onMutate: async (blockId) => {
      const rootKey = timeBlocksRootKey(userId)
      await queryClient.cancelQueries({ queryKey: rootKey })
      const snapshots = queryClient.getQueriesData<AgendaBlock[]>({
        queryKey: rootKey,
      })

      for (const [queryKey] of snapshots) {
        queryClient.setQueryData<AgendaBlock[]>(queryKey, (prev) =>
          prev ? prev.filter((b) => b.id !== blockId) : prev,
        )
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
      void queryClient.invalidateQueries({ queryKey: timeBlocksRootKey(userId) })
      void queryClient.invalidateQueries({
        queryKey: scheduledTaskCountsQueryKey(userId),
      })
    },
  })
}
