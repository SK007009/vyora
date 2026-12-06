# VYORA — Build Checklist (`tasks.md`)

Feed one phase at a time into Antigravity. Do not start the next phase until the current phase passes `typecheck`, `build`, and manual/unit verification.

## Phase 0: Project Scaffold & Theme

* [x] Initialize Vite + React 19 + TypeScript (strict) project.
* [x] Configure Tailwind CSS + `shadcn/ui` + midnight-navy CSS variables from `project.md`.
* [x] Install `@supabase/supabase-js`, `@tanstack/react-query`, `zustand`, `date-fns`, `@date-fns/tz`, `lucide-react`, `react-router-dom`, `vitest`.
* [x] Set up `src/lib/supabase.ts`, `src/lib/queryClient.ts`, and `.env.example`.
* [x] Add PWA manifest (`public/manifest.json`) with VYORA branding.

## Phase 1: Auth, Profile & App Shell

* [x] Apply `database.md` migration to Supabase and generate `src/types/database.ts`.
* [x] Build `AuthPage` (`/auth` — sign-up, sign-in, password reset) and protected route guard for `/app/*`.
* [x] Auto-sync browser IANA timezone to `profiles.timezone` on first login if still `'UTC'`.
* [x] Build responsive `AppShell` (desktop sidebar + mobile bottom navigation) with routes: `/app`, `/app/tasks`, `/app/agenda`, `/app/habits`, `/app/settings`.
* [x] Build `SettingsPage` (display name, timezone selector, week start day, sign out).

## Phase 2: Task Management & Categories

* [x] Build `src/services/tasks.ts` and `src/services/categories.ts` + TanStack Query hooks.
* [x] Build `TasksPage` with create/edit modal, inline status checkbox (optimistic), priority badge, category pill, and due date picker.
* [x] Add filters (Active/Completed, Priority, Category, Scheduled/Unscheduled) and sorting (Due date, Priority, Created).
* [x] Implement safe delete modal (default: detach linked time blocks; optional checkbox: delete blocks too).
* [x] Emit `task_created` and `task_completed` analytics events.

## Phase 3: Time-Blocked Daily & Weekly Agenda

* [x] Write pure layout utilities in `src/features/agenda/layout.ts` (15-min snap, 23:59 clamp, side-by-side overlap column layout) + Vitest unit tests.
* [x] Build `src/services/timeBlocks.ts` + TanStack Query hooks.
* [x] Build `AgendaPage` with Day / Week view switcher, date navigator, and live current-time cyan indicator line.
* [x] Implement click/drag-to-create, drag-to-move, and resize-handle interactions (15-min snap).
* [x] Desktop: add collapsible Unscheduled Tasks sidebar with drag-onto-grid (creates 30-min linked block).
* [x] Mobile: add "Schedule" action on tasks opening a clean date/start-time/duration sheet.
* [x] Emit `time_block_created` analytics event.

## Phase 4: Basic Habit Tracking

* [x] Write pure streak & 30-day consistency math in `src/features/habits/streak.ts` + Vitest unit tests (verify 12:01 AM rule and weekday rest days).
* [x] Build `src/services/habits.ts` + TanStack Query hooks.
* [x] Build `HabitsPage` with habit creation/edit/archive modal (`daily` vs. custom `weekdays`).
* [x] Render 7-day rolling check-off strip (today + past 6 days toggleable, future disabled), current streak badge, and 30-day consistency percentage.
* [x] Emit `habit_logged` analytics event.

## Phase 5: Today's Command Dashboard & Realtime Sync

* [x] Write `src/features/dashboard/selectors.ts` + unit tests.
* [x] Build `DashboardPage` (`/app`) with the 4 locked panels:
  1. Today's Timeline (chronological blocks + current-time line + quick add)
  2. Today's Priorities (top 5 overdue / due today / high-priority tasks)
  3. Today's Habits (scheduled today + one-tap check-off)
  4. Daily Progress Strip (tasks done, habits done/scheduled, hours blocked)
* [x] Implement `src/hooks/useRealtimeSync.ts` subscribing to `tasks`, `time_blocks`, `habits`, and `habit_logs` for the signed-in user and invalidating affected queries.

## Phase 6: Public 3D Rotunda Landing (`/`) — `rotunda.md`

*(Decoupled: can be executed before Phase 1 or after Phase 5)*

* [x] Install `three`, `@types/three`, `@react-three/fiber`, `@react-three/drei`.
* [x] Build `createCurvedTile.ts` (concave `PlaneGeometry` with non-mirrored UVs) + Vitest unit test.
* [x] Build `RotundaScene.tsx` with 3-stage scroll choreography (shaft fall + FOV warp -> land behind silhouette -> browse/lift-off) and shortest-path wrap-around rotation.
* [x] Build `ScreenWall.tsx` using the two-tier architecture (texture atlas for 180 wall slots; high-res texture/video only on the single active lifted screen).
* [x] Wire lazy-loaded `RotundaExperience.tsx` to `/` with floating VYORA top bar (`/auth`, `/app`), bottom-left active HUD, keyboard controls (`ArrowLeft`, `ArrowRight`, `Escape`), and `prefers-reduced-motion` 2D fallback.
* [x] Verify Vite build splits Three.js into its own async chunk (not in `/app` main bundle).

## Phase 7: QA & Deployment

* [x] Verify all Loading, Empty, and Error states across desktop and mobile viewports (`AppErrorBoundary`, `NotFoundPage`, `AgendaGrid` sticky header scroll sync, `HabitRow` 375px layout).
* [x] Audit RLS policies (`0001_initial_schema.sql`), `.gitignore`, and client bundle for cross-tenant isolation and zero leaked secrets.
* [x] Run `npm run typecheck`, `npm run test`, and `npm run build` (confirming Three.js chunk isolation).
* [x] Add `vercel.json` SPA rewrites/security headers and complete production metadata (`index.html`, `manifest.webmanifest`) ready for Vercel / Cloudflare Pages deployment.