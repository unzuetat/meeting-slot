import { Locale } from '../types'

const translations = {
  es: {
    // App
    'app.title': 'MeetingSlot',
    'app.subtitle': 'Búsqueda inteligente de disponibilidad',

    // Navigation
    'nav.search': 'Búsqueda',
    'nav.calendar': 'Calendario',
    'nav.people': 'Personas',
    'nav.settings': 'Configuración',

    // Search panel
    'search.participants': 'Participantes',
    'search.participants.placeholder': 'Buscar por nombre o departamento…',
    'search.required': 'Requerido',
    'search.optional': 'Opcional',
    'search.dateRange': 'Rango de búsqueda',
    'search.from': 'Desde',
    'search.to': 'Hasta',
    'search.duration': 'Duración',
    'search.duration.30': '30 min',
    'search.duration.60': '1 hora',
    'search.duration.90': '1,5 horas',
    'search.duration.120': '2 horas',
    'search.duration.custom': 'Personalizado',
    'search.filters': 'Filtros',
    'search.workingDays': 'Solo días laborables',
    'search.timeRange': 'Franja horaria',
    'search.excludePeriods': 'Exclusiones',
    'search.maxResults': 'Máx. resultados',
    'search.tentativeAsBusy': 'Tratar tentativo como ocupado',
    'search.button': 'Buscar huecos',
    'search.searching': 'Buscando…',

    // Results
    'results.title': 'Resultados',
    'results.empty': 'No se encontraron huecos disponibles',
    'results.slot': 'Hueco',
    'results.score': 'Puntuación',
    'results.available': 'Disponibles',
    'results.unavailable': 'No disponibles',
    'results.copyOutlook': 'Copiar para Outlook',
    'results.copied': '¡Copiado!',
    'results.allAvailable': 'Todos disponibles',
    'results.someUnavailable': 'Algunos no disponibles',

    // Calendar
    'calendar.week': 'Semana',
    'calendar.previous': 'Anterior',
    'calendar.next': 'Siguiente',
    'calendar.today': 'Hoy',

    // People
    'people.title': 'Personas',
    'people.department': 'Departamento',
    'people.all': 'Todos',
    'people.viewCalendar': 'Ver calendario',

    // Settings
    'settings.title': 'Configuración',
    'settings.holidays': 'Festivos',
    'settings.exclusions': 'Exclusiones personalizadas',
    'settings.addExclusion': 'Añadir exclusión',
    'settings.language': 'Idioma',

    // Departments
    'dept.PMO': 'PMO',
    'dept.Datos': 'Datos',
    'dept.Cliente': 'Cliente',
    'dept.Arquitectura': 'Arquitectura',

    // Days
    'day.mon': 'Lun',
    'day.tue': 'Mar',
    'day.wed': 'Mié',
    'day.thu': 'Jue',
    'day.fri': 'Vie',
    'day.sat': 'Sáb',
    'day.sun': 'Dom',
  },
  en: {
    'app.title': 'MeetingSlot',
    'app.subtitle': 'Smart availability search',

    'nav.search': 'Search',
    'nav.calendar': 'Calendar',
    'nav.people': 'People',
    'nav.settings': 'Settings',

    'search.participants': 'Participants',
    'search.participants.placeholder': 'Search by name or department…',
    'search.required': 'Required',
    'search.optional': 'Optional',
    'search.dateRange': 'Search range',
    'search.from': 'From',
    'search.to': 'To',
    'search.duration': 'Duration',
    'search.duration.30': '30 min',
    'search.duration.60': '1 hour',
    'search.duration.90': '1.5 hours',
    'search.duration.120': '2 hours',
    'search.duration.custom': 'Custom',
    'search.filters': 'Filters',
    'search.workingDays': 'Working days only',
    'search.timeRange': 'Time range',
    'search.excludePeriods': 'Exclusions',
    'search.maxResults': 'Max results',
    'search.tentativeAsBusy': 'Treat tentative as busy',
    'search.button': 'Find slots',
    'search.searching': 'Searching…',

    'results.title': 'Results',
    'results.empty': 'No available slots found',
    'results.slot': 'Slot',
    'results.score': 'Score',
    'results.available': 'Available',
    'results.unavailable': 'Unavailable',
    'results.copyOutlook': 'Copy for Outlook',
    'results.copied': 'Copied!',
    'results.allAvailable': 'All available',
    'results.someUnavailable': 'Some unavailable',

    'calendar.week': 'Week',
    'calendar.previous': 'Previous',
    'calendar.next': 'Next',
    'calendar.today': 'Today',

    'people.title': 'People',
    'people.department': 'Department',
    'people.all': 'All',
    'people.viewCalendar': 'View calendar',

    'settings.title': 'Settings',
    'settings.holidays': 'Holidays',
    'settings.exclusions': 'Custom exclusions',
    'settings.addExclusion': 'Add exclusion',
    'settings.language': 'Language',

    'dept.PMO': 'PMO',
    'dept.Datos': 'Data',
    'dept.Cliente': 'Client',
    'dept.Arquitectura': 'Architecture',

    'day.mon': 'Mon',
    'day.tue': 'Tue',
    'day.wed': 'Wed',
    'day.thu': 'Thu',
    'day.fri': 'Fri',
    'day.sat': 'Sat',
    'day.sun': 'Sun',
  },
} as const

export type TranslationKey = keyof (typeof translations)['es']

export function t(key: TranslationKey, locale: Locale = 'es'): string {
  return translations[locale]?.[key] ?? key
}

export function createT(locale: Locale) {
  return (key: TranslationKey) => t(key, locale)
}
