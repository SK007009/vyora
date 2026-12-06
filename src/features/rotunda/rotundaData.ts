export const ROTUNDA_CONFIG = {
  RADIUS: 12,
  COLS: 18,
  ROWS: 10,
  TOTAL_SLOTS: 180,
  TILE_W: 3.85,
  TILE_H: 2.0,
  ROW_GAP: 0.28,
  BASE_Y: 1.6,
  PULL_OFFSET: 3.6,
  ACTIVE_SCALE: 1.18,
  ATLAS_COUNT: 3,
  ATLAS_GRID: 8,
  ATLAS_SIZE: 2048,
} as const

/**
 * Distinct luminous spectrum color per cylinder row (row 0 = bottom -> row 9 = top).
 */
export const ROW_COLORS: readonly string[] = [
  '#06B6D4', // Row 0 (bottom): Electric Cyan
  '#10B981', // Row 1: Vivid Emerald
  '#8B5CF6', // Row 2: Electric Violet
  '#EC4899', // Row 3: Hot Magenta / Pink
  '#F59E0B', // Row 4: Luminous Amber
  '#3B82F6', // Row 5: Sky / Azure Blue
  '#F43F5E', // Row 6: Coral Red
  '#14B8A6', // Row 7: Bright Teal
  '#6366F1', // Row 8: Vivid Indigo
  '#EAB308', // Row 9 (top): Warm Gold / Lime
] as const

export function getRowColor(row: number): string {
  const clamped = Math.max(0, Math.min(ROW_COLORS.length - 1, Math.floor(row)))
  return ROW_COLORS[clamped]
}

export type RotundaVariant =
  | 'dashboard'
  | 'agenda'
  | 'habits'
  | 'tasks'
  | 'timeline'
  | 'sync'

export interface ShowcaseTemplate {
  title: string
  subtitle: string
  category: string
  metric: string
  accent: 'purple' | 'cyan'
  variant: RotundaVariant
}

export interface RotundaSlot extends ShowcaseTemplate {
  index: number
  col: number
  row: number
  accentHex: string
  atlasIndex: number
  uvOffset: [number, number]
  uvScale: number
}

export const SHOWCASE_TEMPLATES: readonly ShowcaseTemplate[] = [
  {
    title: "Today's Command Dashboard",
    subtitle: 'Chronological timeline, top 5 priorities, habits, and daily progress in one calm view.',
    category: 'Command Center',
    metric: '4/5 Priorities Done',
    accent: 'purple',
    variant: 'dashboard',
  },
  {
    title: '15-Minute Snap Agenda',
    subtitle: 'Drag unscheduled tasks directly onto your daily or weekly grid with zero friction.',
    category: 'Time Blocking',
    metric: '6.5h Scheduled',
    accent: 'cyan',
    variant: 'agenda',
  },
  {
    title: 'Deterministic Habit Streaks',
    subtitle: 'Smart streak protection at 12:01 AM plus trailing 30-day consistency percentages.',
    category: 'Habit Engine',
    metric: '21-Day Streak',
    accent: 'cyan',
    variant: 'habits',
  },
  {
    title: 'Focused Task Triage',
    subtitle: 'Filter by priority, category, or scheduled state with instant optimistic check-offs.',
    category: 'Task Flow',
    metric: '12 Active Tasks',
    accent: 'purple',
    variant: 'tasks',
  },
  {
    title: 'Live Current-Time Indicator',
    subtitle: 'A subtle cyan horizon tracks your day in real time across your local IANA timezone.',
    category: 'Time Awareness',
    metric: 'Live Sync',
    accent: 'cyan',
    variant: 'timeline',
  },
  {
    title: 'Multi-Tab Cloud Realtime',
    subtitle: 'Changes to tasks, blocks, and habits propagate instantaneously via Supabase Realtime.',
    category: 'Cloud Sync',
    metric: '< 80ms Sync',
    accent: 'purple',
    variant: 'sync',
  },
  {
    title: 'Side-by-Side Overlap Columns',
    subtitle: 'Concurrent time blocks arrange cleanly side-by-side with an amber conflict border.',
    category: 'Agenda Layout',
    metric: 'Zero Hidden Blocks',
    accent: 'purple',
    variant: 'agenda',
  },
  {
    title: '7-Day Rolling Habit Strip',
    subtitle: 'Review and log the last 7 local calendar days while keeping future dates locked.',
    category: 'Daily Cadence',
    metric: '94% Consistency',
    accent: 'cyan',
    variant: 'habits',
  },
  {
    title: 'Safe Block Detachment',
    subtitle: 'Deleting a task preserves your scheduled history unless you opt to remove blocks.',
    category: 'Data Integrity',
    metric: 'RLS Protected',
    accent: 'purple',
    variant: 'tasks',
  },
  {
    title: 'Desktop & Mobile Workspace',
    subtitle: 'Full drag-and-drop grid on desktop; one-tap scheduling sheet on mobile viewports.',
    category: 'Responsive UI',
    metric: 'PWA Ready',
    accent: 'cyan',
    variant: 'dashboard',
  },
  {
    title: 'Midnight Navy Calm',
    subtitle: 'Low-glare #090D1A canvas paired with electric purple and cyan focus accents.',
    category: 'Design System',
    metric: 'WCAG AA Contrast',
    accent: 'purple',
    variant: 'timeline',
  },
  {
    title: 'Custom Weekday Schedules',
    subtitle: 'Define daily habits or specific weekday cadences without breaking rest-day streaks.',
    category: 'Habit Rules',
    metric: 'Mon–Fri Active',
    accent: 'cyan',
    variant: 'habits',
  },
] as const

const CELLS_PER_ATLAS = ROTUNDA_CONFIG.ATLAS_GRID * ROTUNDA_CONFIG.ATLAS_GRID

export const ROTUNDA_SLOTS: readonly RotundaSlot[] = Array.from(
  { length: ROTUNDA_CONFIG.TOTAL_SLOTS },
  (_, index) => {
    const col = index % ROTUNDA_CONFIG.COLS
    const row = Math.floor(index / ROTUNDA_CONFIG.COLS)
    const template = SHOWCASE_TEMPLATES[(col + row * 3) % SHOWCASE_TEMPLATES.length]
    const atlasIndex = Math.floor(index / CELLS_PER_ATLAS)
    const cellInAtlas = index % CELLS_PER_ATLAS
    const cellCol = cellInAtlas % ROTUNDA_CONFIG.ATLAS_GRID
    const cellRow = Math.floor(cellInAtlas / ROTUNDA_CONFIG.ATLAS_GRID)
    const uvScale = 1 / ROTUNDA_CONFIG.ATLAS_GRID
    // WebGL texture V origin is bottom-left; canvas row 0 is at the top.
    const uOffset = cellCol * uvScale
    const vOffset = 1 - (cellRow + 1) * uvScale

    return {
      ...template,
      index,
      col,
      row,
      accentHex: getRowColor(row),
      atlasIndex,
      uvOffset: [uOffset, vOffset],
      uvScale,
    }
  },
)
