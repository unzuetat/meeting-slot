import { CalendarEvent, EventType } from '../types'
import { people } from './people'
import { isHoliday } from './holidays'

// ── Seeded random for deterministic calendars ─────────────
function seededRandom(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807 + 0) % 2147483647
    return (s - 1) / 2147483646
  }
}

// ── Realistic meeting titles ──────────────────────────────
const meetingTitles = {
  PMO: [
    'Seguimiento de proyectos',
    'Comité de cambios',
    'Revisión de riesgos',
    'Planning semanal',
    'Sync con dirección',
    'Revisión de hitos',
    'Preparación steering committee',
    'Review de indicadores',
  ],
  Datos: [
    'Daily datos',
    'Revisión de pipelines',
    'Sprint planning',
    'Demo de dashboards',
    'Sesión de calidad de datos',
    'Arquitectura de datos',
    'Sync con producto',
    'Retrospectiva',
  ],
  Cliente: [
    'Reunión de cuenta',
    'Seguimiento de incidencias',
    'Onboarding nuevo cliente',
    'Review de satisfacción',
    'Comité de servicio',
    'Sesión de formación',
    'Escalado técnico',
    'Planning semanal',
  ],
  Arquitectura: [
    'Review de arquitectura',
    'Sesión de diseño',
    'Evaluación tecnológica',
    'Sync con desarrollo',
    'Comité de seguridad',
    'Review de infraestructura',
    'Spike técnico',
    'Revisión de estándares',
  ],
}

const allDayTitles = ['Formación interna', 'Jornada de equipo', 'Workshop estratégico', 'Offsite']

// ── Vacation assignments (2-3 people) ─────────────────────
interface VacationPlan {
  personId: string
  weekOffset: number // which week (0-3)
  days: number       // how many days
}

const vacationPlans: VacationPlan[] = [
  { personId: 'cli-04', weekOffset: 1, days: 5 },  // Diego — full week 2
  { personId: 'dat-03', weekOffset: 2, days: 3 },  // Sergio — Mon-Wed week 3
  { personId: 'arq-05', weekOffset: 3, days: 4 },  // Héctor — Mon-Thu week 4
]

// ── Generator ─────────────────────────────────────────────
export function generateCalendarEvents(): CalendarEvent[] {
  const events: CalendarEvent[] = []
  const now = new Date()
  const rand = seededRandom(42)
  let eventId = 0

  // Start from next Monday
  const startDate = new Date(now)
  startDate.setDate(startDate.getDate() + ((8 - startDate.getDay()) % 7 || 7))
  startDate.setHours(0, 0, 0, 0)

  for (const person of people) {
    const deptTitles = meetingTitles[person.department]

    // Check if this person has vacation
    const vacation = vacationPlans.find((v) => v.personId === person.id)

    for (let week = 0; week < 4; week++) {
      const weekStart = new Date(startDate)
      weekStart.setDate(weekStart.getDate() + week * 7)

      // ── Vacation events ──────────────────────────────
      if (vacation && vacation.weekOffset === week) {
        for (let d = 0; d < vacation.days && d < 5; d++) {
          const day = new Date(weekStart)
          day.setDate(day.getDate() + d)

          if (isHoliday(day)) continue

          events.push({
            id: `evt-${++eventId}`,
            personId: person.id,
            title: 'Vacaciones',
            start: new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0),
            end: new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 59),
            isAllDay: true,
            visibility: 'public',
            type: 'outOfOffice',
          })
        }
        continue // skip regular events for vacation week
      }

      // ── Recurring Monday morning standup ─────────────
      const monday = new Date(weekStart)
      if (!isHoliday(monday)) {
        events.push({
          id: `evt-${++eventId}`,
          personId: person.id,
          title: 'Standup semanal',
          start: new Date(monday.getFullYear(), monday.getMonth(), monday.getDate(), 9, 0),
          end: new Date(monday.getFullYear(), monday.getMonth(), monday.getDate(), 9, 30),
          isAllDay: false,
          visibility: 'public',
          type: 'busy',
        })
      }

      // ── Recurring Friday review ──────────────────────
      const friday = new Date(weekStart)
      friday.setDate(friday.getDate() + 4)
      if (!isHoliday(friday)) {
        events.push({
          id: `evt-${++eventId}`,
          personId: person.id,
          title: 'Revisión semanal',
          start: new Date(friday.getFullYear(), friday.getMonth(), friday.getDate(), 16, 0),
          end: new Date(friday.getFullYear(), friday.getMonth(), friday.getDate(), 17, 0),
          isAllDay: false,
          visibility: 'public',
          type: 'busy',
        })
      }

      // ── Random events (3-7 per week minus the 2 recurring) ──
      const extraCount = Math.floor(rand() * 5) + 1 // 1-5 extra events
      for (let e = 0; e < extraCount; e++) {
        const dayOffset = Math.floor(rand() * 5) // Mon-Fri
        const day = new Date(weekStart)
        day.setDate(day.getDate() + dayOffset)

        if (isHoliday(day)) continue

        // Decide if all-day event (5% chance)
        if (rand() < 0.05) {
          events.push({
            id: `evt-${++eventId}`,
            personId: person.id,
            title: allDayTitles[Math.floor(rand() * allDayTitles.length)],
            start: new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0),
            end: new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 59),
            isAllDay: true,
            visibility: 'public',
            type: 'busy',
          })
          continue
        }

        // Regular meeting
        const hour = Math.floor(rand() * 8) + 9 // 9-16
        const minute = rand() < 0.5 ? 0 : 30
        const durationMins = [30, 60, 60, 90][Math.floor(rand() * 4)]
        const startTime = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute)
        const endTime = new Date(startTime.getTime() + durationMins * 60 * 1000)

        // Don't go past 18:00
        if (endTime.getHours() > 18 || (endTime.getHours() === 18 && endTime.getMinutes() > 0)) {
          endTime.setHours(18, 0, 0, 0)
        }

        const types: EventType[] = ['busy', 'busy', 'busy', 'tentative']
        const visibility: ('public' | 'private')[] = ['public', 'public', 'public', 'private']

        events.push({
          id: `evt-${++eventId}`,
          personId: person.id,
          title:
            visibility[Math.floor(rand() * visibility.length)] === 'private'
              ? 'Ocupado'
              : deptTitles[Math.floor(rand() * deptTitles.length)],
          start: startTime,
          end: endTime,
          isAllDay: false,
          visibility: visibility[Math.floor(rand() * visibility.length)],
          type: types[Math.floor(rand() * types.length)],
        })
      }
    }
  }

  return events
}

/** Get events for a specific person */
export function getEventsForPerson(events: CalendarEvent[], personId: string): CalendarEvent[] {
  return events.filter((e) => e.personId === personId)
}

/** Get events for a specific date range */
export function getEventsInRange(
  events: CalendarEvent[],
  start: Date,
  end: Date
): CalendarEvent[] {
  return events.filter((e) => e.start < end && e.end > start)
}
