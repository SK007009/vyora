import { Link } from 'react-router-dom'
import { ArrowLeft, LayoutDashboard } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export function NotFoundPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--bg-canvas)] px-4 text-[var(--text-primary)]">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-2">
          <div className="flex items-center justify-between">
            <Badge variant="secondary">404</Badge>
            <span className="text-xs font-semibold tracking-wider text-[var(--text-muted)]">
              VYORA
            </span>
          </div>
          <CardTitle className="text-2xl">Page not found</CardTitle>
          <CardDescription>
            The route you requested does not exist or may have moved.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Button asChild variant="outline">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Home
            </Link>
          </Button>
          <Button asChild>
            <Link to="/app">
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              Open Workspace
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
