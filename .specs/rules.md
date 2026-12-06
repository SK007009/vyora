# VYORA — Engineering & Agent Rules (`rules.md`)

Follow these rules strictly on every prompt, refactor, and feature implementation.

---

## 1. Scope Discipline
- **Never** add deferred features (Projects, Focus Timers, Goals, AI, Team Sharing, External Calendar Sync).
- If a prompt is ambiguous, default to the simplest implementation that satisfies `project.md` (or `rotunda.md` for `/`).
- Keep PRs/changes focused on a single phase from `tasks.md`.

---

## 2. Architecture & Data Access
- **No direct Supabase calls inside React components.** All database queries and mutations must live in `src/services/` and be consumed via TanStack Query hooks in `src/hooks/`.
- **Strict state separation:**
  - Server data (`tasks`, `time_blocks`, `habits`, `habit_logs`, `categories`, `profiles`) -> **TanStack Query**.
  - Ephemeral UI state (selected date, day/week toggle, open modals, active filters) -> **Zustand**.
- Use optimistic updates for task completion checkboxes, habit toggles, and time-block drag/resize operations, with clean rollback on error.
- Always use generated TypeScript types from Supabase (`src/types/database.ts`). Never use `any`.

---

## 3. 3D Bundle Isolation (`rotunda.md`)
- `three`, `@react-three/fiber`, and `@react-three/drei` are **strictly forbidden** outside `src/features/rotunda/`.
- `RotundaExperience` must be loaded via `React.lazy()` on the `/` route so WebGL dependencies never enter the `/app` productivity bundle.
- Never mount 180 `<video>` elements or 180 individual high-res textures; follow the two-tier atlas/hero architecture in `rotunda.md`.

---

## 4. Timezone & Date Safety (CRITICAL)
- **Never** parse date-only strings with `new Date("YYYY-MM-DD")`.
- Always use `date-fns` and `@date-fns/tz` with the user's `profiles.timezone`.
- `tasks.due_date` and `habit_logs.log_date` are **local calendar dates (`YYYY-MM-DD`)**, never UTC timestamps.
- `time_blocks.start_at` and `time_blocks.end_at` are **UTC `timestamptz`** converted to/from `profiles.timezone` at the UI boundary.
- Enforce the v1 time-block invariants in both UI and service layers:
  - Minimum duration: `15` minutes.
  - Snap increments: `15` minutes.
  - `end_at > start_at`.
  - Clamp blocks to `23:59` local time (no cross-midnight blocks).

---

## 5. Domain Logic Purity
- Keep pure business logic in `src/features/` with zero React or Supabase imports so it is 100% unit-testable with Vitest:
  - `src/features/habits/streak.ts` (streak & 30-day consistency math)
  - `src/features/agenda/layout.ts` (side-by-side overlap column calculation & 15-min snapping)
  - `src/features/dashboard/selectors.ts` (today's priority sorting & daily progress stats)
  - `src/features/rotunda/createCurvedTile.ts` (concave tile geometry math)

---

## 6. UI, Styling & Accessibility
- Use the exact Focused Studio Light/Dark semantic design tokens defined in `project.md`. Do not hardcode arbitrary grays or raw hex backgrounds in `/auth` or `/app/*` components.
- Every view must be **mobile-first responsive**:
  - Desktop (`>= 1024px`): left sidebar + multi-column dashboard + weekly/daily drag-and-drop grid.
  - Mobile (`< 1024px`): bottom navigation bar + single-column dashboard + daily agenda default with tap-to-schedule modal.
- Every data-fetching view must explicitly handle **Loading (skeleton)**, **Empty (clear CTA)**, and **Error (retry button)** states.
- All interactive elements must have accessible labels, keyboard focus rings, and WCAG AA contrast in both Light Mode (`#111827` on `#F7F8FA`/`#FFFFFF`) and Dark Mode (`#F3F4F6` on `#0F1115`/`#16181D`).

---

## 7. Security & Privacy
- Never bypass Row Level Security (RLS) or use the Supabase `service_role` key in frontend code.
- Only expose `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env`.
- Deleting a task must default to detaching its `time_blocks` (`task_id = NULL`) unless the user explicitly checks "Also delete scheduled blocks".

---

## 8. Verification Before Marking Done
Before considering any task complete:
1. Run `npm run typecheck` (`tsc --noEmit`) with zero errors.
2. Run `npm run build` with zero errors.
3. Run `npm run test` (Vitest) for any modified logic in `src/features/`.