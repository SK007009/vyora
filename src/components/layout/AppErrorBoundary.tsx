import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

interface AppErrorBoundaryProps {
  children: ReactNode
}

interface AppErrorBoundaryState {
  hasError: boolean
  errorMessage: string | null
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected workspace error occurred.',
    }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error captured cleanly by boundary fallback UI
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--bg-canvas)] px-4 text-[var(--text-primary)]">
        <Card className="w-full max-w-md border-[var(--accent-danger)]/40">
          <CardHeader className="space-y-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-danger)]/15 text-[var(--accent-danger-text)]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <CardTitle>Something went wrong</CardTitle>
            <CardDescription>
              {this.state.errorMessage ??
                'Your workspace encountered an unexpected error. Reloading usually resolves this.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              onClick={() => window.location.reload()}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Reload Workspace
            </Button>
            <Button
              asChild
              variant="outline"
              onClick={() => this.setState({ hasError: false, errorMessage: null })}
            >
              <Link to="/">Return Home</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }
}
