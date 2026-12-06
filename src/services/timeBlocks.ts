import { supabase } from '@/lib/supabase'
import { trackAnalyticsEvent } from '@/services/profile'
import type { Database } from '@/types/database'

type TimeBlockRow = Database['public']['Tables']['time_blocks']['Row']
type TimeBlockUpdateRow = Database['public']['Tables']['time_blocks']['Update']
type TaskRow = Database['public']['Tables']['tasks']['Row']

export type LinkedTaskSummary = Pick<
  TaskRow,
  'id' | 'status' | 'priority' | 'category_id'
>

export interface AgendaBlock extends TimeBlockRow {
  task: LinkedTaskSummary | null
}

export interface CreateTimeBlockInput {
  title: string
  startAtUtc: string
  endAtUtc: string
  taskId?: string | null
  linkedTask?: LinkedTaskSummary | null
}

export interface UpdateTimeBlockInput {
  title?: string
  startAtUtc?: string
  endAtUtc?: string
}

function validateBlockTitle(title: string): string {
  const trimmed = title.trim()
  if (trimmed.length < 1 || trimmed.length > 200) {
    throw new Error('Time block title must be between 1 and 200 characters.')
  }
  return trimmed
}

function validateBlockTimestamps(startAtUtc: string, endAtUtc: string): number {
  const startMs = Date.parse(startAtUtc)
  const endMs = Date.parse(endAtUtc)
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    throw new Error('Invalid start or end timestamp.')
  }
  if (endMs <= startMs) {
    throw new Error('End time must be after start time.')
  }
  const durationSeconds = (endMs - startMs) / 1000
  if (durationSeconds < 900) {
    throw new Error('Time blocks must be at least 15 minutes long.')
  }
  return Math.round(durationSeconds / 60)
}

const AGENDA_SELECT = '*, task:tasks(id, status, priority, category_id)'

export async function getAgendaBlocks(
  userId: string,
  rangeStartUtc: string,
  rangeEndUtc: string,
): Promise<AgendaBlock[]> {
  const { data, error } = await supabase
    .from('time_blocks')
    .select(AGENDA_SELECT)
    .eq('user_id', userId)
    .lt('start_at', rangeEndUtc)
    .gt('end_at', rangeStartUtc)
    .order('start_at', { ascending: true })

  if (error) throw error
  return (data ?? []) as AgendaBlock[]
}

export async function createTimeBlock(
  userId: string,
  input: CreateTimeBlockInput,
): Promise<AgendaBlock> {
  const title = validateBlockTitle(input.title)
  const durationMinutes = validateBlockTimestamps(input.startAtUtc, input.endAtUtc)

  const { data, error } = await supabase
    .from('time_blocks')
    .insert({
      user_id: userId,
      task_id: input.taskId ?? null,
      title,
      start_at: input.startAtUtc,
      end_at: input.endAtUtc,
    })
    .select(AGENDA_SELECT)
    .single()

  if (error) throw error

  const created = data as AgendaBlock
  void trackAnalyticsEvent(userId, 'time_block_created', {
    block_id: created.id,
    task_id: created.task_id,
    duration_minutes: durationMinutes,
  })

  return created
}

export async function updateTimeBlock(
  userId: string,
  blockId: string,
  input: UpdateTimeBlockInput,
): Promise<AgendaBlock> {
  const patch: TimeBlockUpdateRow = {}

  if (input.title !== undefined) {
    patch.title = validateBlockTitle(input.title)
  }

  if (input.startAtUtc !== undefined || input.endAtUtc !== undefined) {
    if (!input.startAtUtc || !input.endAtUtc) {
      throw new Error('Both start and end times are required when rescheduling.')
    }
    validateBlockTimestamps(input.startAtUtc, input.endAtUtc)
    patch.start_at = input.startAtUtc
    patch.end_at = input.endAtUtc
  }

  const { data, error } = await supabase
    .from('time_blocks')
    .update(patch)
    .eq('id', blockId)
    .eq('user_id', userId)
    .select(AGENDA_SELECT)
    .single()

  if (error) throw error
  return data as AgendaBlock
}

export async function deleteTimeBlock(
  userId: string,
  blockId: string,
): Promise<void> {
  const { error } = await supabase
    .from('time_blocks')
    .delete()
    .eq('id', blockId)
    .eq('user_id', userId)

  if (error) throw error
}
