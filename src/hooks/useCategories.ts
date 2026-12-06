import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Category, Task } from '@/features/tasks/taskUtils'
import { tasksQueryKey } from '@/hooks/useTasks'
import {
  createCategory,
  deleteCategory,
  listCategories,
} from '@/services/categories'
import { useUiStore } from '@/store/uiStore'

export const categoriesQueryKey = (userId: string | undefined) =>
  ['categories', userId] as const

export function useCategories(userId: string | undefined) {
  return useQuery({
    queryKey: categoriesQueryKey(userId),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return listCategories(userId)
    },
    enabled: Boolean(userId),
  })
}

export function useCreateCategory(userId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: { name: string; color?: string }) => {
      if (!userId) throw new Error('Must be signed in to create a category')
      return createCategory(userId, input)
    },
    onSuccess: (created) => {
      queryClient.setQueryData<Category[]>(
        categoriesQueryKey(userId),
        (prev) => (prev ? [...prev, created] : [created]),
      )
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: categoriesQueryKey(userId) })
    },
  })
}

export function useDeleteCategory(userId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (categoryId: string) => {
      if (!userId) throw new Error('Must be signed in to delete a category')
      return deleteCategory(userId, categoryId)
    },
    onSuccess: (_, deletedId) => {
      queryClient.setQueryData<Category[]>(
        categoriesQueryKey(userId),
        (prev) => (prev ? prev.filter((c) => c.id !== deletedId) : prev),
      )

      // Mirror Postgres ON DELETE SET NULL cleanly in cached tasks
      queryClient.setQueryData<Task[]>(tasksQueryKey(userId), (prev) =>
        prev
          ? prev.map((task) =>
              task.category_id === deletedId
                ? { ...task, category_id: null }
                : task,
            )
          : prev,
      )

      const { taskFilters, setTaskFilter } = useUiStore.getState()
      if (taskFilters.categoryId === deletedId) {
        setTaskFilter('categoryId', 'all')
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: categoriesQueryKey(userId) })
      void queryClient.invalidateQueries({ queryKey: tasksQueryKey(userId) })
    },
  })
}
