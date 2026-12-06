import { getAgendaRange, shiftYmd } from '@/features/agenda/layout'
import type { Habit, HabitLog } from '@/features/habits/streak'
import type { Category, Task } from '@/features/tasks/taskUtils'
import { listCategories } from '@/services/categories'
import { getHabitLogs, getHabits } from '@/services/habits'
import { listTasks } from '@/services/tasks'
import { getAgendaBlocks, type AgendaBlock } from '@/services/timeBlocks'

export interface DashboardSnapshot {
  tasks: Task[]
  categories: Category[]
  blocks: AgendaBlock[]
  habits: Habit[]
  habitLogs: HabitLog[]
}

export async function getDashboardSnapshot(params: {
  userId: string
  localDate: string
  timeZone: string
}): Promise<DashboardSnapshot> {
  const { userId, localDate, timeZone } = params
  const { rangeStartUtc, rangeEndUtc } = getAgendaRange({
    anchorYmd: localDate,
    viewMode: 'day',
    timeZone,
    weekStartsOn: 1,
  })
  const logsStartYmd = shiftYmd(localDate, -365, timeZone)

  const [tasks, categories, blocks, habits, habitLogs] = await Promise.all([
    listTasks(userId),
    listCategories(userId),
    getAgendaBlocks(userId, rangeStartUtc, rangeEndUtc),
    getHabits(userId, false),
    getHabitLogs(userId, logsStartYmd, localDate),
  ])

  return { tasks, categories, blocks, habits, habitLogs }
}
