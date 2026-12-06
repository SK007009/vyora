import { create } from 'zustand'
import type { AgendaViewMode } from '@/features/agenda/layout'
import {
  DEFAULT_TASK_FILTERS,
  type TaskFilterState,
  type TaskSortBy,
} from '@/features/tasks/taskUtils'
import { applyTheme, getStoredTheme, type ThemeMode } from '@/lib/theme'

export interface BlockEditorState {
  open: boolean
  mode: 'create' | 'edit'
  blockId: string | null
  taskId: string | null
  title: string
  ymd: string
  startMinute: number
  endMinute: number
}

interface UiState {
  theme: ThemeMode
  setTheme: (theme: ThemeMode) => void
  toggleTheme: () => void

  activeDate: string
  setActiveDate: (date: string) => void

  agendaViewMode: AgendaViewMode | null
  setAgendaViewMode: (mode: AgendaViewMode) => void

  agendaBacklogOpen: boolean
  setAgendaBacklogOpen: (open: boolean) => void

  selectedBlockId: string | null
  setSelectedBlockId: (id: string | null) => void

  blockEditor: BlockEditorState | null
  openBlockEditor: (editor: Omit<BlockEditorState, 'open'>) => void
  closeBlockEditor: () => void

  taskFilters: TaskFilterState
  taskSortBy: TaskSortBy
  setTaskFilter: <K extends keyof TaskFilterState>(
    key: K,
    value: TaskFilterState[K],
  ) => void
  resetTaskFilters: () => void
  setTaskSortBy: (sortBy: TaskSortBy) => void
}

export const useUiStore = create<UiState>((set, get) => ({
  theme: getStoredTheme(),
  setTheme: (theme) => {
    applyTheme(theme)
    set({ theme })
  },
  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark'
    applyTheme(next)
    set({ theme: next })
  },

  activeDate: '',
  setActiveDate: (activeDate) => set({ activeDate }),

  agendaViewMode: null,
  setAgendaViewMode: (agendaViewMode) => set({ agendaViewMode }),

  agendaBacklogOpen: true,
  setAgendaBacklogOpen: (agendaBacklogOpen) => set({ agendaBacklogOpen }),

  selectedBlockId: null,
  setSelectedBlockId: (selectedBlockId) => set({ selectedBlockId }),

  blockEditor: null,
  openBlockEditor: (editor) =>
    set({
      blockEditor: { ...editor, open: true },
      selectedBlockId: editor.blockId,
    }),
  closeBlockEditor: () =>
    set({
      blockEditor: null,
      selectedBlockId: null,
    }),

  taskFilters: DEFAULT_TASK_FILTERS,
  taskSortBy: 'due_date',
  setTaskFilter: (key, value) =>
    set((state) => ({
      taskFilters: {
        ...state.taskFilters,
        [key]: value,
      },
    })),
  resetTaskFilters: () => set({ taskFilters: DEFAULT_TASK_FILTERS }),
  setTaskSortBy: (taskSortBy) => set({ taskSortBy }),
}))
