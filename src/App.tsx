import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { AppErrorBoundary } from '@/components/layout/AppErrorBoundary'
import { AppShell } from '@/components/layout/AppShell'
import { AuthProvider } from '@/hooks/useAuth'
import { queryClient } from '@/lib/queryClient'
import { AgendaPage } from '@/pages/AgendaPage'
import { AuthPage } from '@/pages/AuthPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { HabitsPage } from '@/pages/HabitsPage'
import { LandingPage } from '@/pages/LandingPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { TasksPage } from '@/pages/TasksPage'

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public 3D Rotunda Showcase (lazy-loaded) */}
            <Route path="/" element={<LandingPage />} />

            {/* Public Auth Route */}
            <Route path="/auth" element={<AuthPage />} />

            {/* Protected Workspace Routes guarded by AppErrorBoundary */}
            <Route element={<ProtectedRoute />}>
              <Route
                path="/app"
                element={
                  <AppErrorBoundary>
                    <AppShell />
                  </AppErrorBoundary>
                }
              >
                <Route index element={<DashboardPage />} />
                <Route path="tasks" element={<TasksPage />} />
                <Route path="agenda" element={<AgendaPage />} />
                <Route path="habits" element={<HabitsPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}

export default App
