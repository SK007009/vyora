import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  CheckSquare,
  Flame,
  LayoutDashboard,
  LogOut,
  Moon,
  RefreshCw,
  Settings,
  Sun,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/hooks/useAuth'
import { useProfile } from '@/hooks/useProfile'
import { useRealtimeSync } from '@/hooks/useRealtimeSync'
import { cn } from '@/lib/utils'
import { signOut } from '@/services/auth'
import { useUiStore } from '@/store/uiStore'

const NAV_ITEMS = [
  { to: '/app', label: 'Today', icon: LayoutDashboard, end: true },
  { to: '/app/tasks', label: 'Tasks', icon: CheckSquare, end: false },
  { to: '/app/agenda', label: 'Agenda', icon: CalendarDays, end: false },
  { to: '/app/habits', label: 'Habits', icon: Flame, end: false },
  { to: '/app/settings', label: 'Settings', icon: Settings, end: false },
] as const

export function AppShell() {
  const { user } = useAuth()
  const navigate = useNavigate()
  useRealtimeSync(user?.id)

  const theme = useUiStore((s) => s.theme)
  const toggleTheme = useUiStore((s) => s.toggleTheme)

  const {
    data: profile,
    isLoading: profileLoading,
    isError: profileError,
    refetch: refetchProfile,
  } = useProfile(user?.id)
  const [signingOut, setSigningOut] = useState(false)

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      await signOut()
      navigate('/auth', { replace: true })
    } finally {
      setSigningOut(false)
    }
  }

  const displayLabel =
    profile?.display_name?.trim() || user?.email?.split('@')[0] || 'Workspace'

  const ThemeIcon = theme === 'dark' ? Sun : Moon
  const themeLabel = theme === 'dark' ? 'Light Mode' : 'Dark Mode'

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] lg:flex">
      {/* Desktop Left Sidebar (>= 1024px) */}
      <aside
        aria-label="Workspace sidebar"
        className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--border-subtle)] lg:bg-[var(--bg-surface)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <Link
            to="/app"
            className="flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] font-bold text-[var(--accent-primary)]"
            >
              V
            </span>
            <span className="text-base font-semibold tracking-wider">VYORA</span>
          </Link>
        </div>

        <nav aria-label="Workspace navigation" className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
                    isActive
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white shadow-sm'
                      : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="space-y-3 border-t border-[var(--border-subtle)] p-4">
          {profileLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-24" />
            </div>
          ) : profileError ? (
            <div className="flex items-center justify-between gap-2 text-xs text-[var(--accent-danger-text)]">
              <span>Profile unavailable</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => void refetchProfile()}
                aria-label="Retry loading profile"
                className="h-7 px-2"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                {displayLabel}
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs text-[var(--text-muted)]">
                  {user?.email}
                </span>
                <Badge variant="outline" className="shrink-0 text-[10px]">
                  {profile?.timezone ?? 'UTC'}
                </Badge>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="flex-1 justify-start"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {signingOut ? 'Signing out…' : 'Sign Out'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${themeLabel}`}
              title={`Switch to ${themeLabel}`}
              className="h-8 w-8 shrink-0"
            >
              <ThemeIcon className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar (< 1024px) */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 py-3 backdrop-blur-md lg:hidden">
          <Link
            to="/app"
            className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm font-bold text-[var(--accent-primary)]"
            >
              V
            </span>
            <span className="text-sm font-semibold tracking-wider">VYORA</span>
          </Link>

          <div className="flex items-center gap-2">
            {profileLoading ? (
              <Skeleton className="h-5 w-20 rounded-full" />
            ) : (
              <Badge variant="outline" className="max-w-[140px] truncate text-[11px]">
                {profile?.timezone ?? 'UTC'}
              </Badge>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${themeLabel}`}
              className="h-8 w-8"
            >
              <ThemeIcon className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:py-8 lg:pb-10">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation (< 1024px) */}
      <nav
        aria-label="Mobile workspace navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md lg:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent-primary)]',
                    isActive
                      ? 'text-[var(--accent-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                  )
                }
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
