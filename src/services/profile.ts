import { detectBrowserTimeZone, resolveInitialTimezoneSync } from '@/lib/dateUtils'
import { supabase } from '@/lib/supabase'
import type { Database, Json } from '@/types/database'

export type Profile = Database['public']['Tables']['profiles']['Row']
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update']

export async function getProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()

  if (error) throw error
  return data
}

export async function updateProfile(
  userId: string,
  updates: Pick<ProfileUpdate, 'display_name' | 'timezone' | 'week_starts_on'>,
): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select('*')
    .single()

  if (error) throw error
  return data
}

/**
 * Syncs browser IANA timezone on first login when profiles.timezone is still 'UTC'.
 */
export async function syncBrowserTimezoneIfUtc(profile: Profile): Promise<Profile> {
  const browserTimezone = detectBrowserTimeZone()
  const nextTimezone = resolveInitialTimezoneSync(profile.timezone, browserTimezone)
  if (!nextTimezone) return profile

  return updateProfile(profile.id, { timezone: nextTimezone })
}

export async function trackAnalyticsEvent(
  userId: string,
  eventName: string,
  metadata: Record<string, Json> = {},
): Promise<void> {
  try {
    await supabase.from('analytics_events').insert({
      user_id: userId,
      event_name: eventName,
      metadata,
    })
  } catch {
    // Non-blocking analytics hook
  }
}
