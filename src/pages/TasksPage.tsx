import { useMemo, useState } from 'react'
import { CheckSquare, FolderKanban, Plus, RefreshCw } from 'lucide-react'
import { CategoryManagerModal } from '@/components/tasks/CategoryManagerModal'
import { DeleteTaskModal } from '@/components/tasks/DeleteTaskModal'
import { TaskCard } from '@/components/tasks/TaskCard'
import { TaskFilters } from '@/components/tasks/TaskFilters'
import { TaskFormModal } from '@/components/tasks/TaskFormModal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  filterAndSortTasks,
  getTodayYmdInTimeZone,
  type Category,
  type Task,
  type TaskPriority,
} from '@/features/tasks/taskUtils'
import { useAuth } from '@/hooks/useAuth'
import {
  useCategories,
  useCreateCategory,
  useDeleteCategory,
} from '@/hooks/useCategories'
import { useProfile } from '@/hooks/useProfile'
import {
  useCreateTask,
  useDeleteTask,
  useScheduledTaskCounts,
  useTasks,
  useToggleTaskStatus,
  useUpdateTask,
} from '@/hooks/useTasks'
import { useUiStore } from '@/store/uiStore'

export function TasksPage() {
  const { user } = useAuth()
  const { data: profile } = useProfile(user?.id)
  const tasksQuery = useTasks(user?.id)
  const categoriesQuery = useCategories(user?.id)
  const scheduledCountsQuery = useScheduledTaskCounts(user?.id)

  const createTaskMutation = useCreateTask(user?.id)
  const updateTaskMutation = useUpdateTask(user?.id)
  const toggleTaskMutation = useToggleTaskStatus(user?.id)
  const deleteTaskMutation = useDeleteTask(user?.id)
  const createCategoryMutation = useCreateCategory(user?.id)
  const deleteCategoryMutation = useDeleteCategory(user?.id)

  const taskFilters = useUiStore((s) => s.taskFilters)
  const taskSortBy = useUiStore((s) => s.taskSortBy)
  const setTaskFilter = useUiStore((s) => s.setTaskFilter)
  const resetTaskFilters = useUiStore((s) => s.resetTaskFilters)
  const setTaskSortBy = useUiStore((s) => s.setTaskSortBy)

  const [formOpen, setFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null)
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [deletingCategoryId, setDeletingCategoryId] = useState<string | null>(null)

  const todayYmd = useMemo(
    () => getTodayYmdInTimeZone(profile?.timezone ?? 'UTC'),
    [profile?.timezone],
  )

  const categoriesById = useMemo(() => {
    const map = new Map<string, Category>()
    for (const cat of categoriesQuery.data ?? []) {
      map.set(cat.id, cat)
    }
    return map
  }, [categoriesQuery.data])

  const scheduledCounts = scheduledCountsQuery.data ?? {}
  const scheduledTaskIds = useMemo(
    () => new Set(Object.keys(scheduledCounts)),
    [scheduledCounts],
  )

  const visibleTasks = useMemo(
    () =>
      filterAndSortTasks(
        tasksQuery.data ?? [],
        scheduledTaskIds,
        taskFilters,
        taskSortBy,
      ),
    [tasksQuery.data, scheduledTaskIds, taskFilters, taskSortBy],
  )

  const totalTasks = tasksQuery.data?.length ?? 0
  const activeCount = useMemo(
    () => (tasksQuery.data ?? []).filter((t) => t.status === 'todo').length,
    [tasksQuery.data],
  )

  const openCreateModal = () => {
    createTaskMutation.reset()
    updateTaskMutation.reset()
    setEditingTask(null)
    setFormOpen(true)
  }

  const openEditModal = (task: Task) => {
    createTaskMutation.reset()
    updateTaskMutation.reset()
    setEditingTask(task)
    setFormOpen(true)
  }

  const handleTaskSubmit = async (values: {
    title: string
    description: string
    priority: TaskPriority
    categoryId: string | null
    dueDate: string | null
  }) => {
    if (editingTask) {
      await updateTaskMutation.mutateAsync({
        taskId: editingTask.id,
        input: values,
      })
    } else {
      await createTaskMutation.mutateAsync(values)
    }
    setFormOpen(false)
    setEditingTask(null)
  }

  const handleToggleStatus = (task: Task) => {
    const nextStatus = task.status === 'done' ? 'todo' : 'done'
    toggleTaskMutation.mutate({ taskId: task.id, nextStatus })
  }

  const handleConfirmDelete = async (deleteScheduledBlocks: boolean) => {
    if (!taskToDelete) return
    await deleteTaskMutation.mutateAsync({
      taskId: taskToDelete.id,
      deleteScheduledBlocks,
    })
    setTaskToDelete(null)
  }

  const handleCreateCategory = async (input: { name: string; color: string }) => {
    await createCategoryMutation.mutateAsync(input)
  }

  const handleDeleteCategory = async (categoryId: string) => {
    setDeletingCategoryId(categoryId)
    try {
      await deleteCategoryMutation.mutateAsync(categoryId)
    } finally {
      setDeletingCategoryId(null)
    }
  }

  const isLoading = tasksQuery.isLoading || categoriesQuery.isLoading

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
            {!tasksQuery.isLoading && (
              <Badge variant="secondary">{activeCount} active</Badge>
            )}
          </div>
          <p className="text-sm text-[var(--text-muted)]">
            Capture, prioritize, categorize, and track your tasks.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              createCategoryMutation.reset()
              deleteCategoryMutation.reset()
              setCategoryModalOpen(true)
            }}
          >
            <FolderKanban className="h-4 w-4" aria-hidden="true" />
            Categories
          </Button>
          <Button type="button" onClick={openCreateModal}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Task
          </Button>
        </div>
      </header>

      <TaskFilters
        filters={taskFilters}
        sortBy={taskSortBy}
        categories={categoriesQuery.data ?? []}
        onFilterChange={setTaskFilter}
        onSortChange={setTaskSortBy}
        onReset={resetTaskFilters}
      />

      {toggleTaskMutation.isError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--accent-danger)]/40 bg-[var(--accent-danger)]/10 px-4 py-3 text-xs text-[var(--accent-danger-text)]"
        >
          <span>
            {toggleTaskMutation.error instanceof Error
              ? toggleTaskMutation.error.message
              : 'Could not update task status. Changes were rolled back.'}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => toggleTaskMutation.reset()}
          >
            Dismiss
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading tasks">
          {[0, 1, 2, 3].map((idx) => (
            <Card key={idx}>
              <CardContent className="flex items-start gap-3 p-4">
                <Skeleton className="mt-0.5 h-5 w-5 rounded-md" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : tasksQuery.isError || categoriesQuery.isError ? (
        <Card>
          <CardHeader>
            <CardTitle>Unable to load tasks</CardTitle>
            <CardDescription>
              {tasksQuery.error instanceof Error
                ? tasksQuery.error.message
                : categoriesQuery.error instanceof Error
                  ? categoriesQuery.error.message
                  : 'There was a problem loading your tasks.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              onClick={() => {
                void tasksQuery.refetch()
                void categoriesQuery.refetch()
              }}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : totalTasks === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--accent-primary)]">
              <CheckSquare className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h2 className="text-base font-semibold">No tasks yet</h2>
              <p className="max-w-sm text-sm text-[var(--text-muted)]">
                Create your first task with a priority, category, and optional due date.
              </p>
            </div>
            <Button type="button" onClick={openCreateModal} className="mt-1">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create First Task
            </Button>
          </CardContent>
        </Card>
      ) : visibleTasks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <div className="space-y-1">
              <h2 className="text-base font-semibold">No matching tasks</h2>
              <p className="text-sm text-[var(--text-muted)]">
                Try adjusting your active/completed, priority, category, or schedule filters.
              </p>
            </div>
            <Button type="button" variant="outline" onClick={resetTaskFilters}>
              Reset Filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {visibleTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              category={
                task.category_id ? categoriesById.get(task.category_id) : undefined
              }
              scheduledBlockCount={scheduledCounts[task.id] ?? 0}
              todayYmd={todayYmd}
              onToggleStatus={handleToggleStatus}
              onEdit={openEditModal}
              onDelete={(target) => {
                deleteTaskMutation.reset()
                setTaskToDelete(target)
              }}
            />
          ))}
        </div>
      )}

      <TaskFormModal
        open={formOpen}
        task={editingTask}
        categories={categoriesQuery.data ?? []}
        isSubmitting={createTaskMutation.isPending || updateTaskMutation.isPending}
        submitError={
          editingTask
            ? updateTaskMutation.error instanceof Error
              ? updateTaskMutation.error.message
              : null
            : createTaskMutation.error instanceof Error
              ? createTaskMutation.error.message
              : null
        }
        onClose={() => {
          setFormOpen(false)
          setEditingTask(null)
        }}
        onSubmit={handleTaskSubmit}
      />

      <CategoryManagerModal
        open={categoryModalOpen}
        categories={categoriesQuery.data ?? []}
        isCreating={createCategoryMutation.isPending}
        deletingCategoryId={deletingCategoryId}
        errorMessage={
          createCategoryMutation.error instanceof Error
            ? createCategoryMutation.error.message
            : deleteCategoryMutation.error instanceof Error
              ? deleteCategoryMutation.error.message
              : null
        }
        onClose={() => setCategoryModalOpen(false)}
        onCreateCategory={handleCreateCategory}
        onDeleteCategory={handleDeleteCategory}
      />

      <DeleteTaskModal
        task={taskToDelete}
        scheduledBlockCount={taskToDelete ? (scheduledCounts[taskToDelete.id] ?? 0) : 0}
        isDeleting={deleteTaskMutation.isPending}
        errorMessage={
          deleteTaskMutation.error instanceof Error
            ? deleteTaskMutation.error.message
            : null
        }
        onClose={() => setTaskToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
