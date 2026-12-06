import {
  validateHabitFields,
  type Habit,
  type HabitFrequencyType,
  type HabitLog,
} from '@/features/habits/streak'
import { isValidYmdDate } from '@/features/tasks/taskUtils'
import { supabase } from '@/lib/supabase'
import { trackAnalyticsEvent } from '@/services/profile'

export interface HabitInput {
  title: string
  frequencyType: HabitFrequencyType
  scheduledDays: number[]
}

export async function getHabits(
  userId: string,
  includeArchived: boolean = false,
): Promise<Habit[]> {
  let query = supabase
    .from('habits')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })

  if (!includeArchived) {
    query = query.eq('archived', false)
  }

  const { data, error } = await query
  if (error) throw error
  return data
}

export async function createHabit(
  userId: string,
  input: HabitInput,
): Promise<Habit> {
  const validated = validateHabitFields(input)

  const { data, error } = await supabase
    .from('habits')
    .insert({
      user_id: userId,
      title: validated.title,
      frequency_type: validated.frequency_type,
      scheduled_days: validated.scheduled_days,
      archived: false,
    })
    .select('*')
    .single()

  if (error) throw error
  return data
}

export async function updateHabit(
  userId: string,
  habitId: string,
  input: HabitInput,
): Promise<Habit> {
  const validated = validateHabitFields(input)

  const { data, error } = await supabase
    .from('habits')
    .update({
      title: validated.title,
      frequency_type: validated.frequency_type,
      scheduled_days: validated.scheduled_days,
    })
    .eq('id', habitId)
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) throw error
  return data
}

export async function archiveHabit(
  userId: string,
  habitId: string,
): Promise<Habit> {
  const { data, error } = await supabase
    .from('habits')
    .update({ archived: true })
    .eq('id', habitId)
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) throw error
  return data
}

export async function unarchiveHabit(
  userId: string,
  habitId: string,
): Promise<Habit> {
  const { data, error } = await supabase
    .from('habits')
    .update({ archived: false })
    .eq('id', habitId)
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) throw error
  return data
}

export async function getHabitLogs(
  userId: string,
  startLocalDate: string,
  endLocalDate: string,
): Promise<HabitLog[]> {
  if (!isValidYmdDate(startLocalDate) || !isValidYmdDate(endLocalDate)) {
    throw new Error('Habit log date range must use YYYY-MM-DD local dates.')
  }

  const { data, error } = await supabase
    .from('habit_logs')
    .select('*')
    .eq('user_id', userId)
    .gte('log_date', startLocalDate)
    .lte('log_date', endLocalDate)
    .order('log_date', { ascending: false })

  if (error) throw error
  return data
}

export async function toggleHabitLog(params: {
  userId: string
  habitId: string
  localDate: string
  currentlyCompleted: boolean
}): Promise<{ completed: boolean; log: HabitLog | null }> {
  const { userId, habitId, localDate, currentlyCompleted } = params

  if (!isValidYmdDate(localDate)) {
    throw new Error('Habit log date must be a valid YYYY-MM-DD local date.')
  }

  if (currentlyCompleted) {
    const { error } = await supabase
      .from('habit_logs')
      .delete()
      .eq('user_id', userId)
      .eq('habit_id', habitId)
      .eq('log_date', localDate)

    if (error) throw error
    return { completed: false, log: null }
  }

  const { data, error } = await supabase
    .from('habit_logs')
    .insert({
      user_id: userId,
      habit_id: habitId,
      log_date: localDate,
    })
    .select('*')
    .single()

  if (error) throw error

  void trackAnalyticsEvent(userId, 'habit_logged', {
    habit_id: habitId,
    log_date: localDate,
  })

  return { completed: true, log: data }
}
