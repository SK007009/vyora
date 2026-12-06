import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/hooks/useAuth'
import { isSupabaseConfigured } from '@/lib/supabase'
import {
  resetPasswordForEmail,
  signInWithPassword,
  signUpWithPassword,
  updateUserPassword,
} from '@/services/auth'
import { trackAnalyticsEvent } from '@/services/profile'

type AuthMode = 'signin' | 'signup' | 'reset'

interface LocationState {
  from?: {
    pathname?: string
  }
}

export function AuthPage() {
  const { user, isLoading, isPasswordRecovery, clearPasswordRecovery } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [mode, setMode] = useState<AuthMode>('signin')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const redirectTarget =
    (location.state as LocationState | null)?.from?.pathname || '/app'

  if (!isLoading && user && !isPasswordRecovery) {
    return <Navigate to={redirectTarget} replace />
  }

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode)
    setErrorMessage(null)
    setStatusMessage(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)
    setStatusMessage(null)

    if (!isSupabaseConfigured) {
      setErrorMessage(
        'Supabase environment variables are missing. Check vyora/.env and restart the dev server.',
      )
      return
    }

    setSubmitting(true)
    try {
      if (isPasswordRecovery) {
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters long.')
        }
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.')
        }
        await updateUserPassword(password)
        clearPasswordRecovery()
        navigate('/app', { replace: true })
        return
      }

      if (mode === 'signin') {
        await signInWithPassword({ email, password })
        navigate(redirectTarget, { replace: true })
        return
      }

      if (mode === 'signup') {
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters long.')
        }
        const result = await signUpWithPassword({
          email,
          password,
          displayName,
        })
        if (result.user) {
          void trackAnalyticsEvent(result.user.id, 'signup', {
            method: 'email',
          })
        }
        if (result.session) {
          navigate('/app', { replace: true })
        } else {
          setStatusMessage(
            'Account created. Check your inbox to confirm your email address, then sign in.',
          )
          setMode('signin')
          setPassword('')
        }
        return
      }

      await resetPasswordForEmail(email)
      setStatusMessage(
        'Password reset link sent. Check your email to set a new password.',
      )
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Authentication request failed.'
      setErrorMessage(message)
    } finally {
      setSubmitting(false)
    }
  }

  const title = isPasswordRecovery
    ? 'Set a New Password'
    : mode === 'signin'
      ? 'Welcome back to VYORA'
      : mode === 'signup'
        ? 'Create your VYORA account'
        : 'Reset your password'

  const description = isPasswordRecovery
    ? 'Choose a new password for your workspace.'
    : mode === 'signin'
      ? 'Sign in to access your tasks, time-blocked agenda, and habits.'
      : mode === 'signup'
        ? 'Start organizing your day with real-time cloud sync.'
        : 'Enter your account email and we will send you a reset link.'

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 py-10 text-[var(--text-primary)]">
      <div className="mb-6 flex w-full max-w-md items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded-md px-1 py-0.5"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to VYORA
        </Link>

        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm font-bold text-[var(--accent-primary)]"
          >
            V
          </span>
          <span className="text-sm font-semibold tracking-wider">VYORA</span>
        </div>
      </div>

      <Card className="w-full max-w-md">
        <CardHeader className="space-y-2">
          {!isPasswordRecovery && (
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
            >
              {(
                [
                  ['signin', 'Sign In'],
                  ['signup', 'Sign Up'],
                  ['reset', 'Reset'],
                ] as const
              ).map(([tabMode, label]) => {
                const active = mode === tabMode
                return (
                  <button
                    key={tabMode}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => switchMode(tabMode)}
                    className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                      active
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          )}

          <CardTitle className="pt-2 text-xl">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isPasswordRecovery && mode === 'signup' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-display-name"
                  className="block text-xs font-medium text-[var(--text-muted)]"
                >
                  Display Name
                </label>
                <Input
                  id="auth-display-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Alex Rivera"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={80}
                />
              </div>
            )}

            {!isPasswordRecovery && (
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-[var(--text-muted)]"
                >
                  Email
                </label>
                <Input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            )}

            {(isPasswordRecovery || mode === 'signin' || mode === 'signup') && (
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-[var(--text-muted)]"
                >
                  {isPasswordRecovery ? 'New Password' : 'Password'}
                </label>
                <Input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={
                    mode === 'signin' ? 'current-password' : 'new-password'
                  }
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            )}

            {isPasswordRecovery && (
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-xs font-medium text-[var(--text-muted)]"
                >
                  Confirm New Password
                </label>
                <Input
                  id="auth-confirm-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-[var(--accent-danger)]/40 bg-[var(--accent-danger)]/10 px-3 py-2 text-xs text-[var(--accent-danger-text)]"
              >
                {errorMessage}
              </div>
            )}

            {statusMessage && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-lg border border-[var(--accent-success)]/40 bg-[var(--accent-success)]/10 px-3 py-2 text-xs text-[var(--accent-success-text)]"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-success)]"
                  aria-hidden="true"
                />
                <span>{statusMessage}</span>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {isPasswordRecovery
                ? 'Update Password'
                : mode === 'signin'
                  ? 'Sign In'
                  : mode === 'signup'
                    ? 'Create Account'
                    : 'Send Reset Link'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
