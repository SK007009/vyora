# VYORA — Project Specification (v1 MVP)

> **Tagline:** Own Your Time. Shape Your Life.  
> **Type:** Responsive Web App (PWA-ready, mobile-client-ready backend)  
> **Stage:** Greenfield v1 MVP

---

## 1. Product Summary
VYORA is a unified personal productivity workspace that brings **tasks**, **time-blocked scheduling**, **habit tracking**, and **daily progress** into one calm, fast interface backed by real-time cloud sync.

---

## 2. Route Architecture
- **`/` (Public Landing):** Interactive 3D Rotunda showcase (see `rotunda.md`), lazy-loaded so Three.js never impacts the productivity app bundle.
- **`/auth` (Public Auth):** Sign-up, sign-in, and password reset.
- **`/app/*` (Protected Workspace):**
  - `/app` — Today's Command Dashboard
  - `/app/tasks` — Task Management
  - `/app/agenda` — Time-Blocked Daily & Weekly Agenda
  - `/app/habits` — Habit Tracking
  - `/app/settings` — Profile, Timezone & Preferences

---

## 3. Locked Tech Stack
- **Frontend:** React 19, TypeScript (strict mode), Vite
- **Styling & UI:** Tailwind CSS, `shadcn/ui`, Lucide Icons
- **3D Showcase (`/` only):** `three`, `@react-three/fiber`, `@react-three/drei` (strictly lazy-loaded)
- **State Management:**
  - **Server state:** TanStack Query (`@tanstack/react-query`)
  - **Client UI state:** Zustand
- **Date & Time:** `date-fns` + `@date-fns/tz`
- **Backend & Database:** Supabase (PostgreSQL, Supabase Auth, Row Level Security, Realtime)
- **Testing:** Vitest (unit/logic), Playwright (E2E)
- **Deployment:** Vercel or Cloudflare Pages

---

## 4. Strict MVP Scope (Included in v1)
1. **Auth & Profile Basics**
   - Email/password sign-up, sign-in, password reset, sign-out (optional Google OAuth).
   - Auto-created `profiles` row storing `display_name`, browser-detected IANA `timezone`, and `week_starts_on` (`1` = Monday default, `0` = Sunday).
2. **Task Management**
   - Full CRUD (`title`, `description`, `status`: `todo`/`done`, `priority`: `low`/`medium`/`high`, `category_id`, `due_date`).
   - Filter by status, priority, category, and scheduled state (`Unscheduled` vs. `Scheduled`).
   - Sort by due date, priority, or created time.
3. **Time-Blocked Daily & Weekly Agenda**
   - Dedicated `time_blocks` entity optionally linked to a `task_id`.
   - Daily and Weekly calendar grid (default visible 06:00–23:00, scrollable 00:00–24:00).
   - 15-minute snap increments; minimum block duration 15 minutes; no cross-midnight blocks in v1 (clamp at 23:59).
   - Overlapping blocks are allowed and rendered side-by-side with a subtle amber conflict border.
   - Desktop: drag unscheduled tasks from sidebar onto the grid (default 30-min block). Mobile: tap "Schedule" to pick date, start time, and duration.
4. **Basic Habit Tracking**
   - Create/edit/archive habits (`daily` or specific `weekdays` `1..7`).
   - Log completions against local calendar date (`log_date`). Toggle allowed for today and up to 7 days back; future dates are read-only.
   - Deterministic streak calculation (active streak does not reset to `0` at 12:01 AM before the user checks off today) + trailing 30-day consistency rate.
5. **Today's Command Dashboard**
   - **Today's Timeline:** Chronological blocks + live current-time line + quick "Add block".
   - **Today's Priorities:** Top 5 uncompleted tasks (overdue, due today, or `high` priority).
   - **Today's Habits:** Habits scheduled for today with one-tap check-off and streak badge.
   - **Daily Progress Strip:** Tasks completed today, habits completed/scheduled today, hours time-blocked today.
6. **Cloud Sync & Analytics Hooks**
   - Supabase Realtime subscriptions per `user_id` invalidating TanStack Query caches.
   - Lightweight `analytics_events` inserts for signup, task creation/completion, time-block creation, and habit logging.
7. **Public 3D Rotunda Landing (`/`)**
   - Scroll-choreographed Three.js cylindrical gallery showcasing VYORA workflows, fully specified in `rotunda.md`.

---

## 5. Explicit Non-Goals (DO NOT BUILD IN v1)
- Project management / milestones
- Focus mode / Pomodoro timers
- Personal goals hierarchy
- AI scheduling or recommendations
- Team collaboration / shared workspaces
- Google / Apple Calendar integrations
- Offline-first CRDT / local-first conflict resolution
- Custom theme builders

---

## 6. Design Tokens (Focused Studio — Light & Dark Modes)
| Token | Light Mode | Dark Mode (`.dark`) | Usage |
|---|---|---|---|
| `--bg-canvas` | `#F7F8FA` | `#0F1115` | Primary app background |
| `--bg-surface` | `#FFFFFF` | `#16181D` | Cards, panels, calendar grid |
| `--bg-elevated` | `#F0F2F5` | `#1F2229` | Hover surfaces, nested panels |
| `--border-subtle` | `#E5E7EB` | `#262A33` | Grid lines, card borders, dividers |
| `--border-strong` | `#CBD5E1` | `#3E4452` | Checkboxes, prominent controls |
| `--text-primary` | `#111827` | `#F3F4F6` | Primary headings and body text |
| `--text-secondary` | `#4B5563` | `#9CA3AF` | Secondary labels and metadata |
| `--text-muted` | `#6B7280` | `#6B7280` | Tertiary hints, completed items |
| `--accent-primary` | `#4F46E5` | `#6366F1` | Primary CTAs, active nav, time blocks |
| `--accent-success` | `#059669` | `#10B981` | Habit completions, streaks, done checks |
| `--accent-now` | `#E11D48` | `#F43F5E` | Current-time line, high-priority badges |
| `--accent-warning` | `#D97706` | `#F59E0B` | Overlap conflict borders, overdue badges |

---

## 7. Target Folder Structure
```text
src/
├── components/
│   ├── ui/                 # shadcn/ui primitives
│   ├── layout/             # AppShell, Sidebar, MobileNav, TopBar
│   ├── dashboard/          # Dashboard panels
│   ├── tasks/              # TaskList, TaskCard, TaskForm, TaskFilters
│   ├── agenda/             # DayGrid, WeekGrid, TimeBlockCard, TaskBacklogDrawer
│   └── habits/             # HabitList, HabitRow, HabitForm
├── features/
│   ├── agenda/             # Pure layout & clamping math
│   ├── dashboard/          # Pure priority & progress selectors
│   ├── habits/             # Pure streak & consistency math
│   └── rotunda/            # Isolated, lazy-loaded 3D landing showcase (rotunda.md)
├── hooks/                  # TanStack Query hooks & Realtime sync hook
├── lib/                    # supabase.ts, queryClient.ts, dateUtils.ts
├── pages/                  # LandingPage, AuthPage, DashboardPage, TasksPage, AgendaPage, HabitsPage, SettingsPage
├── services/               # Thin Supabase CRUD & analytics wrapper
├── store/                  # Zustand UI store (activeDate, viewMode, drawers)
└── types/                  # Generated Supabase DB types + domain types
```