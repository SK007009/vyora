import {
  buildTaskStatusPayload,
  validateTaskFields,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from '@/features/tasks/taskUtils'
import { supabase } from '@/lib/supabase'
import { trackAnalyticsEvent } from '@/services/profile'
import type { Database } from '@/types/database'

type TaskUpdateRow = Database['public']['Tables']['tasks']['Update']

export interface CreateTaskInput {
  title: string
  description?: string
  priority?: TaskPriority
  categoryId?: string | null
  dueDate?: string | null
}

export interface UpdateTaskInput {
  title?: string
  description?: string
  priority?: TaskPriority
  categoryId?: string | null
  dueDate?: string | null
  status?: TaskStatus
}

export async function listTasks(userId: string): Promise<Task[]> {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

export async function listScheduledTaskCounts(
  userId: string,
): Promise<Record<string, number>> {
  const { data, error } = await supabase
    .from('time_blocks')
    .select('task_id')
    .eq('user_id', userId)
    .not('task_id', 'is', null)

  if (error) throw error

  const counts: Record<string, number> = {}
  for (const row of data) {
    if (row.task_id) {
      counts[row.task_id] = (counts[row.task_id] ?? 0) + 1
    }
  }
  return counts
}

export async function createTask(
  userId: string,
  input: CreateTaskInput,
): Promise<Task> {
  const validated = validateTaskFields({
    title: input.title,
    description: input.description,
    dueDate: input.dueDate,
  })

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      user_id: userId,
      title: validated.title,
      description: validated.description,
      priority: input.priority ?? 'medium',
      category_id: input.categoryId || null,
      due_date: validated.due_date,
      ...buildTaskStatusPayload('todo'),
    })
    .select('*')
    .single()

  if (error) throw error

  void trackAnalyticsEvent(userId, 'task_created', {
    task_id: data.id,
    priority: data.priority,
    has_due_date: data.due_date !== null,
  })

  return data
}

export async function updateTask(
  userId: string,
  taskId: string,
  input: UpdateTaskInput,
): Promise<Task> {
  const patch: TaskUpdateRow = {}

  if (input.title !== undefined) {
    const validated = validateTaskFields({
      title: input.title,
      description: input.description,
      dueDate: input.dueDate,
    })
    patch.title = validated.title
    if (input.description !== undefined) {
      patch.description = validated.description
    }
    if (input.dueDate !== undefined) {
      patch.due_date = validated.due_date
    }
  } else {
    if (input.description !== undefined) {
      patch.description = input.description.trim()
    }
    if (input.dueDate !== undefined) {
      const validated = validateTaskFields({
        title: 'valid',
        dueDate: input.dueDate,
      })
      patch.due_date = validated.due_date
    }
  }

  if (input.priority !== undefined) {
    patch.priority = input.priority
  }

  if (input.categoryId !== undefined) {
    patch.category_id = input.categoryId || null
  }

  if (input.status !== undefined) {
    const statusPayload = buildTaskStatusPayload(input.status)
    patch.status = statusPayload.status
    patch.completed_at = statusPayload.completed_at
  }

  const { data, error } = await supabase
    .from('tasks')
    .update(patch)
    .eq('id', taskId)
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) throw error

  if (input.status === 'done') {
    void trackAnalyticsEvent(userId, 'task_completed', {
      task_id: data.id,
      priority: data.priority,
    })
  }

  return data
}

export async function toggleTaskStatus(
  userId: string,
  taskId: string,
  nextStatus: TaskStatus,
): Promise<Task> {
  const statusPayload = buildTaskStatusPayload(nextStatus)

  const { data, error } = await supabase
    .from('tasks')
    .update(statusPayload)
    .eq('id', taskId)
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) throw error

  if (nextStatus === 'done') {
    void trackAnalyticsEvent(userId, 'task_completed', {
      task_id: data.id,
      priority: data.priority,
    })
  }

  return data
}

export async function deleteTask(
  userId: string,
  taskId: string,
  options: { deleteScheduledBlocks: boolean },
): Promise<void> {
  if (options.deleteScheduledBlocks) {
    const { error: blocksError } = await supabase
      .from('time_blocks')
      .delete()
      .eq('task_id', taskId)
      .eq('user_id', userId)

    if (blocksError) throw blocksError
  }

  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', taskId)
    .eq('user_id', userId)

  if (error) throw error
}
