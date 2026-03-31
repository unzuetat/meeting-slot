import { create } from 'zustand'
import {
  CalendarEvent,
  MeetingFilters,
  MeetingSlot,
  Locale,
  DEFAULT_FILTERS,
  DateRange,
} from '../types'
import { generateCalendarEvents } from '../data'

type View = 'search' | 'calendar' | 'people' | 'settings'

interface ParticipantSelection {
  personId: string
  required: boolean
}

interface AppState {
  // ── Navigation ───────────────────────────────────
  currentView: View
  setView: (view: View) => void

  // ── Locale ───────────────────────────────────────
  locale: Locale
  setLocale: (locale: Locale) => void

  // ── Calendar data ────────────────────────────────
  events: CalendarEvent[]
  initializeEvents: () => void

  // ── Search state ─────────────────────────────────
  selectedParticipants: ParticipantSelection[]
  addParticipant: (personId: string, required?: boolean) => void
  removeParticipant: (personId: string) => void
  toggleRequired: (personId: string) => void

  searchFrom: Date
  searchTo: Date
  setSearchRange: (from: Date, to: Date) => void

  duration: number // minutes
  setDuration: (minutes: number) => void

  filters: MeetingFilters
  setFilters: (filters: Partial<MeetingFilters>) => void

  // ── Results ──────────────────────────────────────
  results: MeetingSlot[]
  setResults: (results: MeetingSlot[]) => void
  isSearching: boolean
  setIsSearching: (searching: boolean) => void

  // ── Settings ─────────────────────────────────────
  customExclusions: DateRange[]
  addExclusion: (exclusion: DateRange) => void
  removeExclusion: (index: number) => void
}

// Default search range: next Monday to 4 weeks out
function getDefaultSearchRange() {
  const now = new Date()
  const from = new Date(now)
  from.setDate(from.getDate() + ((8 - from.getDay()) % 7 || 7))
  from.setHours(0, 0, 0, 0)
  const to = new Date(from)
  to.setDate(to.getDate() + 27) // 4 weeks
  to.setHours(23, 59, 59, 999)
  return { from, to }
}

const { from: defaultFrom, to: defaultTo } = getDefaultSearchRange()

export const useAppStore = create<AppState>((set) => ({
  // Navigation
  currentView: 'search',
  setView: (view) => set({ currentView: view }),

  // Locale
  locale: 'es',
  setLocale: (locale) => set({ locale }),

  // Calendar data
  events: [],
  initializeEvents: () => set({ events: generateCalendarEvents() }),

  // Search state
  selectedParticipants: [],
  addParticipant: (personId, required = false) =>
    set((state) => ({
      selectedParticipants: state.selectedParticipants.some((p) => p.personId === personId)
        ? state.selectedParticipants
        : [...state.selectedParticipants, { personId, required }],
    })),
  removeParticipant: (personId) =>
    set((state) => ({
      selectedParticipants: state.selectedParticipants.filter((p) => p.personId !== personId),
    })),
  toggleRequired: (personId) =>
    set((state) => ({
      selectedParticipants: state.selectedParticipants.map((p) =>
        p.personId === personId ? { ...p, required: !p.required } : p
      ),
    })),

  searchFrom: defaultFrom,
  searchTo: defaultTo,
  setSearchRange: (from, to) => set({ searchFrom: from, searchTo: to }),

  duration: 60,
  setDuration: (minutes) => set({ duration: minutes }),

  filters: DEFAULT_FILTERS,
  setFilters: (partial) =>
    set((state) => ({ filters: { ...state.filters, ...partial } })),

  // Results
  results: [],
  setResults: (results) => set({ results }),
  isSearching: false,
  setIsSearching: (searching) => set({ isSearching: searching }),

  // Settings
  customExclusions: [],
  addExclusion: (exclusion) =>
    set((state) => ({ customExclusions: [...state.customExclusions, exclusion] })),
  removeExclusion: (index) =>
    set((state) => ({
      customExclusions: state.customExclusions.filter((_, i) => i !== index),
    })),
}))
