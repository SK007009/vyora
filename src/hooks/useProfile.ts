import { useEffect, useRef } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getProfile,
  syncBrowserTimezoneIfUtc,
  updateProfile,
  type Profile,
  type ProfileUpdate,
} from '@/services/profile'

export const profileQueryKey = (userId: string | undefined) =>
  ['profile', userId] as const

export function useProfile(userId: string | undefined) {
  const queryClient = useQueryClient()
  const syncedUserIdRef = useRef<string | null>(null)

  const query = useQuery({
    queryKey: profileQueryKey(userId),
    queryFn: () => {
      if (!userId) throw new Error('User ID is required')
      return getProfile(userId)
    },
    enabled: Boolean(userId),
  })

  useEffect(() => {
    const profile = query.data
    if (!profile) return
    if (profile.timezone !== 'UTC') return
    if (syncedUserIdRef.current === profile.id) return

    syncedUserIdRef.current = profile.id
    void syncBrowserTimezoneIfUtc(profile)
      .then((updated) => {
        if (updated.timezone !== profile.timezone) {
          queryClient.setQueryData<Profile>(profileQueryKey(profile.id), updated)
        }
      })
      .catch(() => {
        // Leave retry possible on next mount/reload if transient network error
        syncedUserIdRef.current = null
      })
  }, [query.data, queryClient])

  return query
}

export function useUpdateProfile(userId: string | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (
      updates: Pick<ProfileUpdate, 'display_name' | 'timezone' | 'week_starts_on'>,
    ) => {
      if (!userId) throw new Error('Must be signed in to update profile')
      return updateProfile(userId, updates)
    },
    onSuccess: (updatedProfile) => {
      queryClient.setQueryData<Profile>(
        profileQueryKey(updatedProfile.id),
        updatedProfile,
      )
    },
  })
}
