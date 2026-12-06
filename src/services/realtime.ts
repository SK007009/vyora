import { supabase } from '@/lib/supabase'

export type RealtimeSyncTable =
  | 'tasks'
  | 'time_blocks'
  | 'habits'
  | 'habit_logs'

const SYNCED_TABLES: readonly RealtimeSyncTable[] = [
  'tasks',
  'time_blocks',
  'habits',
  'habit_logs',
]

/**
 * Subscribes to Supabase Realtime postgres_changes filtered strictly by user_id
 * for tasks, time_blocks, habits, and habit_logs.
 */
export function subscribeToUserRealtime(
  userId: string,
  onTableChange: (table: RealtimeSyncTable) => void,
): () => void {
  const channel = supabase.channel(`vyora-sync-${userId}`)
  const filter = `user_id=eq.${userId}`

  for (const table of SYNCED_TABLES) {
    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table,
        filter,
      },
      () => {
        onTableChange(table)
      },
    )
  }

  channel.subscribe()

  return () => {
    void supabase.removeChannel(channel)
  }
}
