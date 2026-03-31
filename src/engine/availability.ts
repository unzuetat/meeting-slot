import { CalendarEvent, MeetingRequest, MeetingSlot, MeetingFilters } from '../types'
import { isWeekday, setTimeFromString, rangesOverlap, parseTimeString } from '../utils/dates'
import { isHoliday } from '../data/holidays'

/**
 * MeetingSlot Availability Engine
 *
 * Pure function — no side effects, no store access.
 * Everything passed as arguments, fully testable in isolation.
 */
export function findAvailableSlots(
  request: MeetingRequest,
  allEvents: CalendarEvent[]
): MeetingSlot[] {
  // Step 1: Generate candidate slots
  const candidates = generateCandidateSlots(request)

  // Step 2: Cross-reference calendars for each candidate
  const scored = candidates.map((slot) =>
    scoreSlot(slot, request, allEvents)
  )

  // Step 3: Filter — discard slots where required participants are missing
  const requiredIds = new Set(request.requiredParticipants)
  const filtered = scored.filter((slot) => {
    if (requiredIds.size === 0) return true
    return request.requiredParticipants.every((id) =>
      slot.availableParticipants.includes(id)
    )
  })

  // Step 4: Sort by score descending, take top N
  filtered.sort((a, b) => b.score - a.score)

  return filtered.slice(0, request.filters.maxResults)
}

// ── Step 1: Generate candidate time slots ─────────────────
function generateCandidateSlots(request: MeetingRequest): { start: Date; end: Date }[] {
  const { searchFrom, searchTo, duration, filters } = request
  const candidates: { start: Date; end: Date }[] = []
  const slotStep = 30 // 30-minute increments

  const { hours: startHour, minutes: startMin } = parseTimeString(filters.timeRange.start)
  const { hours: endHour, minutes: endMin } = parseTimeString(filters.timeRange.end)

  const current = new Date(searchFrom)
  current.setHours(0, 0, 0, 0)

  while (current <= searchTo) {
    // Skip weekends if filter is on
    if (filters.workingDaysOnly && !isWeekday(current)) {
      current.setDate(current.getDate() + 1)
      continue
    }

    // Skip holidays
    if (isHoliday(current)) {
      current.setDate(current.getDate() + 1)
      continue
    }

    // Skip excluded periods
    const dayStart = new Date(current)
    dayStart.setHours(0, 0, 0, 0)
    const dayEnd = new Date(current)
    dayEnd.setHours(23, 59, 59, 999)

    const isExcluded = filters.excludePeriods.some((period) =>
      rangesOverlap(dayStart, dayEnd, period.start, period.end)
    )
    if (isExcluded) {
      current.setDate(current.getDate() + 1)
      continue
    }

    // Generate slots within time range for this day
    const rangeStart = new Date(current)
    rangeStart.setHours(startHour, startMin, 0, 0)

    const rangeEnd = new Date(current)
    rangeEnd.setHours(endHour, endMin, 0, 0)

    let slotStart = new Date(rangeStart)
    while (true) {
      const slotEnd = new Date(slotStart.getTime() + duration * 60 * 1000)

      // Don't go past the time range end
      if (slotEnd > rangeEnd) break

      candidates.push({ start: new Date(slotStart), end: new Date(slotEnd) })

      // Move to next slot (30-min increments)
      slotStart = new Date(slotStart.getTime() + slotStep * 60 * 1000)
    }

    current.setDate(current.getDate() + 1)
  }

  return candidates
}

// ── Step 2+3: Score a slot ────────────────────────────────
function scoreSlot(
  slot: { start: Date; end: Date },
  request: MeetingRequest,
  allEvents: CalendarEvent[]
): MeetingSlot {
  const available: string[] = []
  const unavailable: string[] = []
  const requiredSet = new Set(request.requiredParticipants)

  for (const participantId of request.participants) {
    const personEvents = allEvents.filter((e) => e.personId === participantId)
    const isBusy = isPersonBusy(personEvents, slot.start, slot.end, request.filters)

    if (isBusy) {
      unavailable.push(participantId)
    } else {
      available.push(participantId)
    }
  }

  const total = request.participants.length
  const availableRatio = total > 0 ? available.length / total : 0

  // Required participants ratio
  const requiredTotal = request.requiredParticipants.length
  let requiredRatio = 1
  if (requiredTotal > 0) {
    const requiredAvailable = available.filter((id) => requiredSet.has(id)).length
    requiredRatio = requiredAvailable / requiredTotal
  }

  // Score: 60% general availability, 40% required availability
  const score = Math.round(availableRatio * 60 + requiredRatio * 40)

  return {
    start: slot.start,
    end: slot.end,
    availableCount: available.length,
    totalCount: total,
    availableParticipants: available,
    unavailableParticipants: unavailable,
    score,
    warnings: [],
  }
}

// ── Check if a person is busy during a slot ───────────────
function isPersonBusy(
  events: CalendarEvent[],
  slotStart: Date,
  slotEnd: Date,
  filters: MeetingFilters
): boolean {
  return events.some((event) => {
    // All-day events always block
    if (event.isAllDay && event.type !== 'free') {
      // Check if it's the same day
      const eventDay = event.start.toDateString()
      const slotDay = slotStart.toDateString()
      if (eventDay === slotDay) return true
    }

    // Check time overlap
    if (!rangesOverlap(slotStart, slotEnd, event.start, event.end)) {
      return false
    }

    // Free events don't block
    if (event.type === 'free') return false

    // Busy and outOfOffice always block
    if (event.type === 'busy' || event.type === 'outOfOffice') return true

    // Tentative: depends on filter
    if (event.type === 'tentative') return filters.treatTentativeAsBusy

    return false
  })
}
