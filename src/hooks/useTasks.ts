import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  buildTaskStatusPayload,
  type Task,
  type TaskStatus,
} from '@/features/tasks/taskUtils'
import {
  createTask,
  deleteTask,
  listScheduledTaskCounts,
  listTasks,
  toggleTaskStatus,
  updateTask,
  type CreateTaskInput,
  type UpdateTaskInput,
} from '@/services/tasks'

export const tasksQueryKey = (userId: string | undefined) =>
  ['tasks', userId] as const

export const scheduledTaskCountsQueryKey = (userId: string | undefined) =>
  ['scheduledTaskCounts', userId] as const

export function useTasks(userId: string | undefined) {
  return useQuery({
    queryKey: tasksQueryKey(userId),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return listTasks(userId)
    },
    enabled: Boolean(userId),
  })
}

export function useScheduledTaskCounts(userId: string | undefined) {
  return useQuery({
    queryKey: scheduledTaskCountsQueryKey(userId),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return listScheduledTaskCounts(userId)
    },
    enabled: Boolean(userId),
  })
}

export function useCreateTask(userId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateTaskInput) => {
      if (!userId) throw new Error('Must be signed in to create a task')
      return createTask(userId, input)
    },
    onSuccess: (created) => {
      queryClient.setQueryData<Task[]>(tasksQueryKey(userId), (prev) =>
        prev ? [created, ...prev] : [created],
      )
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: tasksQueryKey(userId) })
    },
  })
}

export function useUpdateTask(userId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ taskId, input }: { taskId: string; input: UpdateTaskInput }) => {
      if (!userId) throw new Error('Must be signed in to update a task')
      return updateTask(userId, taskId, input)
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<Task[]>(tasksQueryKey(userId), (prev) =>
        prev ? prev.map((t) => (t.id === updated.id ? updated : t)) : prev,
      )
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: tasksQueryKey(userId) })
    },
  })
}

export function useToggleTaskStatus(userId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      taskId,
      nextStatus,
    }: {
      taskId: string
      nextStatus: TaskStatus
    }) => {
      if (!userId) throw new Error('Must be signed in to update task status')
      return toggleTaskStatus(userId, taskId, nextStatus)
    },
    onMutate: async ({ taskId, nextStatus }) => {
      const key = tasksQueryKey(userId)
      await queryClient.cancelQueries({ queryKey: key })
      const previousTasks = queryClient.getQueryData<Task[]>(key)
      const statusPayload = buildTaskStatusPayload(nextStatus)

      queryClient.setQueryData<Task[]>(key, (prev) =>
        prev
          ? prev.map((task) =>
              task.id === taskId ? { ...task, ...statusPayload } : task,
            )
          : prev,
      )

      return { previousTasks }
    },
    onError: (_err, _vars, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(tasksQueryKey(userId), context.previousTasks)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: tasksQueryKey(userId) })
    },
  })
}

export function useDeleteTask(userId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      taskId,
      deleteScheduledBlocks,
    }: {
      taskId: string
      deleteScheduledBlocks: boolean
    }) => {
      if (!userId) throw new Error('Must be signed in to delete a task')
      return deleteTask(userId, taskId, { deleteScheduledBlocks })
    },
    onSuccess: (_, { taskId }) => {
      queryClient.setQueryData<Task[]>(tasksQueryKey(userId), (prev) =>
        prev ? prev.filter((t) => t.id !== taskId) : prev,
      )
      queryClient.setQueryData<Record<string, number>>(
        scheduledTaskCountsQueryKey(userId),
        (prev) => {
          if (!prev) return prev
          const next = { ...prev }
          delete next[taskId]
          return next
        },
      )
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: tasksQueryKey(userId) })
      void queryClient.invalidateQueries({
        queryKey: scheduledTaskCountsQueryKey(userId),
      })
    },
  })
}
