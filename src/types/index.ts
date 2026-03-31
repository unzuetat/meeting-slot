// ============================================================
// MeetingSlot — Core Types
// ============================================================

export interface Person {
  id: string
  name: string
  role: string
  department: Department
  email: string
  avatar?: string
}

export type Department = 'PMO' | 'Datos' | 'Cliente' | 'Arquitectura'

export interface CalendarEvent {
  id: string
  personId: string
  title: string
  start: Date
  end: Date
  isAllDay: boolean
  visibility?: 'public' | 'private' | 'free'
  type: EventType
}

export type EventType = 'busy' | 'tentative' | 'free' | 'outOfOffice'

export interface DateRange {
  start: Date
  end: Date
  label?: string
}

export interface MeetingRequest {
  participants: string[]
  requiredParticipants: string[]
  duration: number
  searchFrom: Date
  searchTo: Date
  filters: MeetingFilters
}

export interface MeetingFilters {
  workingDaysOnly: boolean
  timeRange: {
    start: string
    end: string
  }
  excludePeriods: DateRange[]
  maxResults: number
  minAttendees: number
  treatTentativeAsBusy: boolean
}

export interface MeetingSlot {
  start: Date
  end: Date
  availableCount: number
  totalCount: number
  availableParticipants: string[]
  unavailableParticipants: string[]
  score: number
  warnings: string[]
}

export interface Holiday {
  date: Date
  name: string
  nameEn: string
  scope: 'national' | 'regional'
}

/**
 * Recurring time block — protects a time range for specific people/departments.
 * personIds + deptIds: who it applies to. Both empty = everyone.
 * days: 1=Mon..5=Fri. Empty = every working day.
 */
export interface TimeBlock {
  id: string
  label: string
  timeStart: string
  timeEnd: string
  days: number[]
  personIds: string[]
  deptIds: Department[]
}

export interface DateExclusion {
  id: string
  start: string
  end: string
  label: string
}

export type Locale = 'es' | 'en'
export type View = 'search' | 'calendar' | 'people' | 'settings'

export interface ParticipantSelection {
  personId: string
  required: boolean
}

export const DEFAULT_FILTERS: MeetingFilters = {
  workingDaysOnly: true,
  timeRange: { start: '09:00', end: '18:00' },
  excludePeriods: [],
  maxResults: 10,
  minAttendees: 1,
  treatTentativeAsBusy: false,
}
