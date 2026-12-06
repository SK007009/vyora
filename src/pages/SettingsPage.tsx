import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  Globe,
  Loader2,
  LogOut,
  Moon,
  RefreshCw,
  Sun,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/hooks/useAuth'
import { useProfile, useUpdateProfile } from '@/hooks/useProfile'
import { detectBrowserTimeZone, getSupportedTimeZones } from '@/lib/dateUtils'
import { signOut } from '@/services/auth'
import { useUiStore } from '@/store/uiStore'

export function SettingsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const theme = useUiStore((s) => s.theme)
  const setTheme = useUiStore((s) => s.setTheme)

  const {
    data: profile,
    isLoading,
    isError,
    error,
    refetch,
  } = useProfile(user?.id)
  const updateMutation = useUpdateProfile(user?.id)

  const [displayName, setDisplayName] = useState('')
  const [timezone, setTimezone] = useState('UTC')
  const [weekStartsOn, setWeekStartsOn] = useState<0 | 1>(1)
  const [savedNotice, setSavedNotice] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState<string | null>(null)

  useEffect(() => {
    if (!profile) return
    setDisplayName(profile.display_name)
    setTimezone(profile.timezone)
    setWeekStartsOn(profile.week_starts_on)
  }, [profile])

  const timezoneOptions = useMemo(
    () => getSupportedTimeZones(timezone),
    [timezone],
  )
  const browserTimezone = useMemo(() => detectBrowserTimeZone(), [])

  const isDirty =
    Boolean(profile) &&
    (displayName.trim() !== profile?.display_name ||
      timezone !== profile?.timezone ||
      weekStartsOn !== profile?.week_starts_on)

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSavedNotice(false)
    await updateMutation.mutateAsync({
      display_name: displayName.trim(),
      timezone,
      week_starts_on: weekStartsOn,
    })
    setSavedNotice(true)
  }

  const handleSignOut = async () => {
    setSigningOut(true)
    setSignOutError(null)
    try {
      await signOut()
      navigate('/auth', { replace: true })
    } catch (err) {
      setSignOutError(
        err instanceof Error ? err.message : 'Unable to sign out right now.',
      )
      setSigningOut(false)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading settings">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-56" />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (isError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Unable to load settings</CardTitle>
          <CardDescription>
            {error instanceof Error
              ? error.message
              : 'There was a problem fetching your profile.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" onClick={() => void refetch()}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (!profile) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Profile not found</CardTitle>
          <CardDescription>
            Your profile record is not available yet. Try reloading your profile.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" onClick={() => void refetch()}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Reload Profile
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Manage your display name, IANA timezone, appearance, week cadence, and session.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Profile &amp; Preferences</CardTitle>
            <CardDescription>
              Your timezone controls calendar dates, agenda hours, and habit streaks.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-5">
              <div className="space-y-1.5">
                <label
                  htmlFor="settings-display-name"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Display Name
                </label>
                <Input
                  id="settings-display-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => {
                    setDisplayName(e.target.value)
                    setSavedNotice(false)
                  }}
                  placeholder="How should VYORA address you?"
                  maxLength={80}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="settings-timezone"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Timezone (IANA)
                  </label>
                  {browserTimezone !== timezone && (
                    <button
                      type="button"
                      onClick={() => {
                        setTimezone(browserTimezone)
                        setSavedNotice(false)
                      }}
                      className="inline-flex items-center gap-1 rounded text-xs font-medium text-[var(--accent-primary-text)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                    >
                      <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                      Use browser ({browserTimezone})
                    </button>
                  )}
                </div>
                <select
                  id="settings-timezone"
                  value={timezone}
                  onChange={(e) => {
                    setTimezone(e.target.value)
                    setSavedNotice(false)
                  }}
                  className="flex h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                >
                  {timezoneOptions.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>

              <fieldset className="space-y-2">
                <legend className="text-xs font-medium text-[var(--text-secondary)]">
                  Week Starts On
                </legend>
                <div className="grid grid-cols-2 gap-3 sm:max-w-xs">
                  {(
                    [
                      [1, 'Monday'],
                      [0, 'Sunday'],
                    ] as const
                  ).map(([dayValue, label]) => {
                    const selected = weekStartsOn === dayValue
                    return (
                      <button
                        key={dayValue}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          setWeekStartsOn(dayValue)
                          setSavedNotice(false)
                        }}
                        className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                          selected
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary-text)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              </fieldset>

              {updateMutation.isError && (
                <div
                  role="alert"
                  className="rounded-lg border border-[var(--accent-danger)]/40 bg-[var(--accent-danger)]/10 px-3 py-2 text-xs text-[var(--accent-danger-text)]"
                >
                  {updateMutation.error instanceof Error
                    ? updateMutation.error.message
                    : 'Failed to save preferences.'}
                </div>
              )}

              {savedNotice && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-lg border border-[var(--accent-success)]/40 bg-[var(--accent-success)]/10 px-3 py-2 text-xs text-[var(--accent-success-text)]"
                >
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-[var(--accent-success)]"
                    aria-hidden="true"
                  />
                  <span>Preferences saved.</span>
                </div>
              )}

              <div className="flex items-center gap-3 pt-1">
                <Button
                  type="submit"
                  disabled={!isDirty || updateMutation.isPending}
                >
                  {updateMutation.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  Save Preferences
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>
                Choose Warm Paper Light or Neutral Graphite Dark mode.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Theme mode">
                <button
                  type="button"
                  aria-pressed={theme === 'light'}
                  onClick={() => setTheme('light')}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                    theme === 'light'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Sun className="h-4 w-4" aria-hidden="true" />
                  Light
                </button>
                <button
                  type="button"
                  aria-pressed={theme === 'dark'}
                  onClick={() => setTheme('dark')}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                    theme === 'dark'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Moon className="h-4 w-4" aria-hidden="true" />
                  Dark
                </button>
              </div>
            </CardContent>
          </Card>

          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Account &amp; Session</CardTitle>
              <CardDescription>Signed in via Supabase Auth</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1">
                <p className="text-xs text-[var(--text-muted)]">Email</p>
                <p className="truncate text-sm font-medium">{user?.email}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-[var(--text-muted)]">Active Timezone</p>
                <Badge variant="outline">{profile.timezone}</Badge>
              </div>

              {signOutError && (
                <div
                  role="alert"
                  className="rounded-lg border border-[var(--accent-danger)]/40 bg-[var(--accent-danger)]/10 px-3 py-2 text-xs text-[var(--accent-danger-text)]"
                >
                  {signOutError}
                </div>
              )}

              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => void handleSignOut()}
                disabled={signingOut}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                {signingOut ? 'Signing out…' : 'Sign Out'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
