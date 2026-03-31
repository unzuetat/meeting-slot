import { Holiday } from '../types'

/** Spain national holidays 2026 */
const nationalHolidays: Holiday[] = [
  { date: new Date(2026, 0, 1), name: 'Año Nuevo', nameEn: "New Year's Day", scope: 'national' },
  { date: new Date(2026, 0, 6), name: 'Epifanía del Señor', nameEn: 'Epiphany', scope: 'national' },
  { date: new Date(2026, 3, 2), name: 'Jueves Santo', nameEn: 'Holy Thursday', scope: 'national' },
  { date: new Date(2026, 3, 3), name: 'Viernes Santo', nameEn: 'Good Friday', scope: 'national' },
  { date: new Date(2026, 4, 1), name: 'Fiesta del Trabajo', nameEn: 'Labour Day', scope: 'national' },
  { date: new Date(2026, 7, 15), name: 'Asunción de la Virgen', nameEn: 'Assumption of Mary', scope: 'national' },
  { date: new Date(2026, 9, 12), name: 'Fiesta Nacional de España', nameEn: 'National Day', scope: 'national' },
  { date: new Date(2026, 10, 2), name: 'Todos los Santos', nameEn: "All Saints' Day", scope: 'national' },
  { date: new Date(2026, 11, 7), name: 'Día de la Constitución', nameEn: 'Constitution Day', scope: 'national' },
  { date: new Date(2026, 11, 8), name: 'Inmaculada Concepción', nameEn: 'Immaculate Conception', scope: 'national' },
  { date: new Date(2026, 11, 25), name: 'Navidad', nameEn: 'Christmas Day', scope: 'national' },
]

/** Comunitat Valenciana regional holidays 2026 */
const regionalHolidays: Holiday[] = [
  { date: new Date(2026, 2, 19), name: 'San José / Fallas', nameEn: 'Saint Joseph / Fallas', scope: 'regional' },
  { date: new Date(2026, 3, 6), name: 'Lunes de Pascua', nameEn: 'Easter Monday', scope: 'regional' },
  { date: new Date(2026, 5, 24), name: 'San Juan', nameEn: "Saint John's Day", scope: 'regional' },
  { date: new Date(2026, 9, 9), name: 'Día de la Comunitat Valenciana', nameEn: 'Valencian Community Day', scope: 'regional' },
]

export const holidays: Holiday[] = [...nationalHolidays, ...regionalHolidays]

/** Check if a date is a holiday */
export function isHoliday(date: Date): Holiday | undefined {
  return holidays.find(
    (h) =>
      h.date.getFullYear() === date.getFullYear() &&
      h.date.getMonth() === date.getMonth() &&
      h.date.getDate() === date.getDate()
  )
}

/** Get holidays as DateRange[] for use as excludePeriods */
export function getHolidayExclusions(): { start: Date; end: Date; label: string }[] {
  return holidays.map((h) => ({
    start: new Date(h.date.getFullYear(), h.date.getMonth(), h.date.getDate(), 0, 0),
    end: new Date(h.date.getFullYear(), h.date.getMonth(), h.date.getDate(), 23, 59),
    label: h.name,
  }))
}
