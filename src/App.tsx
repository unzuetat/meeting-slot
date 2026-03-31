import { useState, useCallback } from 'react'
import './styles/app.css'

// Components
import { ParticipantSelector } from './components/ParticipantSelector'
import { ResultCard } from './components/ResultCard'
import { CalendarView } from './components/CalendarView'
import { PeopleView } from './components/PeopleView'
import { SettingsView } from './components/SettingsView'
import { NavIcons } from './components/Icons'

// Data & utils
import { people } from './data/people'
import { isHoliday } from './data/holidays'

// ═══════════════════════════════════════════════════════════
// INLINE TYPES (match the monolith's shapes — will migrate later)
// ═══════════════════════════════════════════════════════════
import type { Department, Locale, View, ParticipantSelection, MeetingSlot, CalendarEvent, DateExclusion, TimeBlock } from './types'

// ═══════════════════════════════════════════════════════════
// DATA GENERATION (seeded random calendar events)
// ═══════════════════════════════════════════════════════════
const meetingTitles: Record<Department, string[]> = {
  PMO: ['Seguimiento de proyectos', 'Comité de cambios', 'Revisión de riesgos', 'Planning semanal', 'Sync con dirección', 'Revisión de hitos'],
  Datos: ['Daily datos', 'Revisión de pipelines', 'Sprint planning', 'Demo de dashboards', 'Sesión de calidad de datos', 'Retrospectiva'],
  Cliente: ['Reunión de cuenta', 'Seguimiento de incidencias', 'Onboarding nuevo cliente', 'Review de satisfacción', 'Comité de servicio', 'Planning semanal'],
  Arquitectura: ['Review de arquitectura', 'Sesión de diseño', 'Evaluación tecnológica', 'Sync con desarrollo', 'Comité de seguridad', 'Spike técnico'],
}

function seededRandom(seed: number) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 } }

function generateEvents(): CalendarEvent[] {
  const events: CalendarEvent[] = []; const rand = seededRandom(42); let eid = 0
  const now = new Date(); const startDate = new Date(now)
  startDate.setDate(startDate.getDate() + ((8 - startDate.getDay()) % 7 || 7)); startDate.setHours(0, 0, 0, 0)
  const vacations = [{ personId: 'cli-04', weekOffset: 1, days: 5 }, { personId: 'dat-03', weekOffset: 2, days: 3 }, { personId: 'arq-05', weekOffset: 3, days: 4 }]
  for (const person of people) {
    const titles = meetingTitles[person.department]; const vac = vacations.find(v => v.personId === person.id)
    for (let week = 0; week < 4; week++) {
      const ws = new Date(startDate); ws.setDate(ws.getDate() + week * 7)
      if (vac && vac.weekOffset === week) {
        for (let d = 0; d < vac.days && d < 5; d++) { const day = new Date(ws); day.setDate(day.getDate() + d); if (isHoliday(day)) continue; events.push({ id: `e${++eid}`, personId: person.id, title: 'Vacaciones', start: new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0), end: new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 59), isAllDay: true, type: 'outOfOffice' }) }
        continue
      }
      const mon = new Date(ws)
      if (!isHoliday(mon)) { events.push({ id: `e${++eid}`, personId: person.id, title: 'Standup semanal', start: new Date(mon.getFullYear(), mon.getMonth(), mon.getDate(), 9, 0), end: new Date(mon.getFullYear(), mon.getMonth(), mon.getDate(), 9, 30), isAllDay: false, type: 'busy' }) }
      const fri = new Date(ws); fri.setDate(fri.getDate() + 4)
      if (!isHoliday(fri)) { events.push({ id: `e${++eid}`, personId: person.id, title: 'Revisión semanal', start: new Date(fri.getFullYear(), fri.getMonth(), fri.getDate(), 16, 0), end: new Date(fri.getFullYear(), fri.getMonth(), fri.getDate(), 17, 0), isAllDay: false, type: 'busy' }) }
      const extra = Math.floor(rand() * 5) + 1
      for (let e = 0; e < extra; e++) {
        const dayOff = Math.floor(rand() * 5); const day = new Date(ws); day.setDate(day.getDate() + dayOff); if (isHoliday(day)) continue
        if (rand() < 0.05) { events.push({ id: `e${++eid}`, personId: person.id, title: 'Formación interna', start: new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0), end: new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 59), isAllDay: true, type: 'busy' }); continue }
        const h = Math.floor(rand() * 8) + 9; const m = rand() < 0.5 ? 0 : 30; const dur = [30, 60, 60, 90][Math.floor(rand() * 4)]
        const st = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m); const en = new Date(st.getTime() + dur * 60000); if (en.getHours() > 18) en.setHours(18, 0, 0, 0)
        const types: CalendarEvent['type'][] = ['busy', 'busy', 'busy', 'tentative']
        events.push({ id: `e${++eid}`, personId: person.id, title: titles[Math.floor(rand() * titles.length)], start: st, end: en, isAllDay: false, type: types[Math.floor(rand() * types.length)] })
      }
    }
  }
  return events
}

// ═══════════════════════════════════════════════════════════
// ENGINE
// ═══════════════════════════════════════════════════════════
function isWeekday(d: Date) { const day = d.getDay(); return day >= 1 && day <= 5 }
function rangesOverlap(aS: Date, aE: Date, bS: Date, bE: Date) { return aS < bE && aE > bS }

function findSlots(participants: string[], requiredIds: string[], duration: number, searchFrom: Date, searchTo: Date, allEvents: CalendarEvent[], workingDaysOnly: boolean, timeStart: string, timeEnd: string, treatTentativeAsBusy: boolean, maxResults: number, exclusions: DateExclusion[], timeBlocks: TimeBlock[]): MeetingSlot[] {
  const [sh, sm] = timeStart.split(':').map(Number); const [eh, em] = timeEnd.split(':').map(Number)
  const requiredSet = new Set(requiredIds); const candidates: { start: Date; end: Date }[] = []
  const cur = new Date(searchFrom); cur.setHours(0, 0, 0, 0)
  while (cur <= searchTo) {
    if (workingDaysOnly && !isWeekday(cur)) { cur.setDate(cur.getDate() + 1); continue }
    if (isHoliday(cur)) { cur.setDate(cur.getDate() + 1); continue }
    const dayStr = cur.toISOString().split('T')[0]
    const excluded = exclusions.some(ex => dayStr >= ex.start && dayStr <= ex.end)
    if (excluded) { cur.setDate(cur.getDate() + 1); continue }
    const rs = new Date(cur); rs.setHours(sh, sm, 0, 0); const re = new Date(cur); re.setHours(eh, em, 0, 0); let ss = new Date(rs)
    while (true) { const se = new Date(ss.getTime() + duration * 60000); if (se > re) break; candidates.push({ start: new Date(ss), end: new Date(se) }); ss = new Date(ss.getTime() + 15 * 60000) }
    cur.setDate(cur.getDate() + 1)
  }
  const personDept: Record<string, Department> = {}; people.forEach(p => { personDept[p.id] = p.department })
  const personBlocks: Record<string, TimeBlock[]> = {}
  for (const pid of participants) {
    const dept = personDept[pid]
    personBlocks[pid] = timeBlocks.filter(tb => {
      if (tb.personIds.length === 0 && tb.deptIds.length === 0) return true
      if (tb.personIds.includes(pid)) return true
      if (tb.deptIds.includes(dept)) return true
      return false
    })
  }
  const results: MeetingSlot[] = []
  for (const slot of candidates) {
    const avail: string[] = []; const unavail: string[] = []
    const slotDay = slot.start.getDay()
    for (const pid of participants) {
      const pEvents = allEvents.filter(e => e.personId === pid); let busy = false
      for (const tb of (personBlocks[pid] || [])) {
        if (tb.days.length > 0 && !tb.days.includes(slotDay)) continue
        const [tbsh, tbsm] = tb.timeStart.split(':').map(Number); const [tbeh, tbem] = tb.timeEnd.split(':').map(Number)
        const tbStart = new Date(slot.start); tbStart.setHours(tbsh, tbsm, 0, 0)
        const tbEnd = new Date(slot.start); tbEnd.setHours(tbeh, tbem, 0, 0)
        if (rangesOverlap(slot.start, slot.end, tbStart, tbEnd)) { busy = true; break }
      }
      if (!busy) {
        for (const ev of pEvents) {
          if (ev.isAllDay && ev.type !== 'free') { if (ev.start.toDateString() === slot.start.toDateString()) { busy = true; break } }
          if (!rangesOverlap(slot.start, slot.end, ev.start, ev.end)) continue
          if (ev.type === 'free') continue; if (ev.type === 'busy' || ev.type === 'outOfOffice') { busy = true; break }
          if (ev.type === 'tentative' && treatTentativeAsBusy) { busy = true; break }
        }
      }
      if (busy) unavail.push(pid); else avail.push(pid)
    }
    const allRequired = requiredIds.every(id => avail.includes(id))
    if (requiredIds.length > 0 && !allRequired) continue
    const total = participants.length; const ratio = total > 0 ? avail.length / total : 0
    const reqRatio = requiredIds.length > 0 ? avail.filter(id => requiredSet.has(id)).length / requiredIds.length : 1
    const score = Math.round(ratio * 60 + reqRatio * 40)
    const warnings: string[] = []
    const slotDateStr = slot.start.toDateString()
    for (const pid of avail) {
      const dayEvts = allEvents.filter(e => e.personId === pid && (e.start.toDateString() === slotDateStr || e.end.toDateString() === slotDateStr) && e.type !== 'free')
      if (dayEvts.length === 0) { const pName = people.find(p => p.id === pid)?.name || pid; warnings.push(pName) }
    }
    results.push({ start: slot.start, end: slot.end, availableCount: avail.length, totalCount: total, availableParticipants: avail, unavailableParticipants: unavail, score, warnings })
  }
  results.sort((a, b) => b.score - a.score)
  return results.slice(0, maxResults)
}

// ═══════════════════════════════════════════════════════════
// i18n
// ═══════════════════════════════════════════════════════════
const T: Record<Locale, Record<string, string>> = {
  es: {
    'app.subtitle': 'Búsqueda inteligente de disponibilidad',
    'nav.search': 'Búsqueda', 'nav.calendar': 'Calendario', 'nav.people': 'Personas', 'nav.settings': 'Configuración',
    'search.participants': 'Participantes', 'search.placeholder': 'Buscar por nombre o departamento…',
    'search.required': 'Req', 'search.optional': 'Opc',
    'search.from': 'Desde', 'search.to': 'Hasta', 'search.duration': 'Duración',
    'search.workingDays': 'Solo días laborables', 'search.timeRange': 'Franja horaria',
    'search.tentative': 'Tentativo = ocupado', 'search.maxResults': 'Máx. resultados',
    'search.button': 'Buscar huecos', 'search.searching': 'Buscando…', 'search.clear': 'Limpiar',
    'results.title': 'Resultados', 'results.empty': 'No se encontraron huecos disponibles.',
    'results.emptyHint': 'Prueba a ampliar el rango o reducir participantes requeridos.',
    'results.available': 'disponibles', 'results.of': 'de',
    'results.copy': 'Copiar', 'results.copied': '¡Copiado!',
    'results.suspect': 'Sin eventos ese día — ¿día libre no registrado?',
    'results.noSearch': 'Selecciona participantes y busca huecos.', 'results.viewCal': 'Ver',
    'calendar.prev': '←', 'calendar.next': '→', 'calendar.today': 'Hoy', 'calendar.slots': 'Huecos encontrados',
    'people.title': 'Personas', 'people.all': 'Todos',
    'settings.title': 'Configuración', 'settings.holidays': 'Festivos cargados',
    'settings.national': 'Nacional', 'settings.regional': 'C. Valenciana',
    'settings.language': 'Idioma', 'settings.exclusions': 'Exclusiones personalizadas',
    'settings.addExclusion': 'Añadir exclusión', 'settings.noExclusions': 'No hay exclusiones añadidas.',
    'settings.label': 'Nombre', 'settings.remove': 'Eliminar',
    'settings.timeBlocks': 'Bloqueos horarios recurrentes',
    'settings.timeBlocks.hint': 'Franjas horarias protegidas que el motor respeta al buscar huecos.',
    'settings.tb.label': 'Nombre', 'settings.tb.from': 'Desde', 'settings.tb.to': 'Hasta',
    'settings.tb.scope': 'Aplica a', 'settings.tb.days': 'Días', 'settings.tb.add': 'Añadir bloqueo',
    'settings.tb.none': 'No hay bloqueos configurados.',
    'settings.tb.allDays': 'Todos', 'settings.tb.everyday': 'L-V',
    'settings.tb.all': 'Todos', 'settings.tb.preset': 'Presets',
    'day.1': 'Lun', 'day.2': 'Mar', 'day.3': 'Mié', 'day.4': 'Jue', 'day.5': 'Vie',
    'dept.PMO': 'PMO', 'dept.Datos': 'Datos', 'dept.Cliente': 'Cliente', 'dept.Arquitectura': 'Arquitectura',
  },
  en: {
    'app.subtitle': 'Smart availability search',
    'nav.search': 'Search', 'nav.calendar': 'Calendar', 'nav.people': 'People', 'nav.settings': 'Settings',
    'search.participants': 'Participants', 'search.placeholder': 'Search by name or department…',
    'search.required': 'Req', 'search.optional': 'Opt',
    'search.from': 'From', 'search.to': 'To', 'search.duration': 'Duration',
    'search.workingDays': 'Working days only', 'search.timeRange': 'Time range',
    'search.tentative': 'Tentative = busy', 'search.maxResults': 'Max results',
    'search.button': 'Find slots', 'search.searching': 'Searching…', 'search.clear': 'Clear',
    'results.title': 'Results', 'results.empty': 'No available slots found.',
    'results.emptyHint': 'Try widening the search range or reducing required participants.',
    'results.available': 'available', 'results.of': 'of',
    'results.copy': 'Copy', 'results.copied': 'Copied!',
    'results.suspect': 'No events that day — unregistered day off?',
    'results.noSearch': 'Select participants and search for slots.', 'results.viewCal': 'View',
    'calendar.prev': '←', 'calendar.next': '→', 'calendar.today': 'Today', 'calendar.slots': 'Found slots',
    'people.title': 'People', 'people.all': 'All',
    'settings.title': 'Settings', 'settings.holidays': 'Loaded holidays',
    'settings.national': 'National', 'settings.regional': 'C. Valenciana',
    'settings.language': 'Language', 'settings.exclusions': 'Custom exclusions',
    'settings.addExclusion': 'Add exclusion', 'settings.noExclusions': 'No exclusions added.',
    'settings.label': 'Label', 'settings.remove': 'Remove',
    'settings.timeBlocks': 'Recurring time blocks',
    'settings.timeBlocks.hint': 'Protected time slots the engine respects when searching.',
    'settings.tb.label': 'Label', 'settings.tb.from': 'From', 'settings.tb.to': 'To',
    'settings.tb.scope': 'Applies to', 'settings.tb.days': 'Days', 'settings.tb.add': 'Add block',
    'settings.tb.none': 'No blocks configured.',
    'settings.tb.allDays': 'All', 'settings.tb.everyday': 'Mon-Fri',
    'settings.tb.all': 'Everyone', 'settings.tb.preset': 'Presets',
    'day.1': 'Mon', 'day.2': 'Tue', 'day.3': 'Wed', 'day.4': 'Thu', 'day.5': 'Fri',
    'dept.PMO': 'PMO', 'dept.Datos': 'Data', 'dept.Cliente': 'Client', 'dept.Arquitectura': 'Architecture',
  },
}

// ═══════════════════════════════════════════════════════════
// UTILS
// ═══════════════════════════════════════════════════════════
function fmtDateInput(d: Date) { const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2, '0'); const dd = String(d.getDate()).padStart(2, '0'); return `${y}-${m}-${dd}` }
function addDays(d: Date, n: number) { const r = new Date(d); r.setDate(r.getDate() + n); return r }

// ═══════════════════════════════════════════════════════════
// APP
// ═══════════════════════════════════════════════════════════
export default function App() {
  const [view, setView] = useState<View>('search')
  const [locale, setLocale] = useState<Locale>('es')
  const [events] = useState<CalendarEvent[]>(() => generateEvents())
  const [participants, setParticipants] = useState<ParticipantSelection[]>([])
  const [results, setResults] = useState<MeetingSlot[]>([])
  const [hasSearched, setHasSearched] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [exclusions, setExclusions] = useState<DateExclusion[]>([])
  const [timeBlocks, setTimeBlocks] = useState<TimeBlock[]>([
    { id: 'default-1', label: 'Almuerzo', timeStart: '10:00', timeEnd: '10:30', days: [], personIds: [], deptIds: [] },
    { id: 'default-2', label: 'Almuerzo largo jueves', timeStart: '10:00', timeEnd: '11:00', days: [4], personIds: [], deptIds: [] },
  ])
  const [calInitialWeek, setCalInitialWeek] = useState<Date | undefined>()
  const [calInitialPeople, setCalInitialPeople] = useState<string[] | undefined>()

  const now = new Date(); const defFrom = new Date(now)
  defFrom.setDate(defFrom.getDate() + ((8 - defFrom.getDay()) % 7 || 7)); defFrom.setHours(0, 0, 0, 0)
  const defTo = addDays(defFrom, 27)

  const [searchFrom, setSearchFrom] = useState(fmtDateInput(defFrom))
  const [searchTo, setSearchTo] = useState(fmtDateInput(defTo))
  const [duration, setDuration] = useState(60)
  const [workingDays, setWorkingDays] = useState(true)
  const [timeStart, setTimeStart] = useState('09:00')
  const [timeEnd, setTimeEnd] = useState('18:00')
  const [tentBusy, setTentBusy] = useState(false)
  const [maxResults, setMaxResults] = useState(10)

  const t = useCallback((k: string) => T[locale]?.[k] ?? k, [locale])
  const addParticipant = (id: string) => { if (!participants.find(p => p.personId === id)) setParticipants(prev => [...prev, { personId: id, required: false }]) }
  const removeParticipant = (id: string) => { setParticipants(prev => prev.filter(p => p.personId !== id)) }
  const toggleRequired = (id: string) => { setParticipants(prev => prev.map(p => p.personId === id ? { ...p, required: !p.required } : p)) }
  const addDepartment = (dept: Department) => { const dp = people.filter(p => p.department === dept); const np = [...participants]; dp.forEach(p => { if (!np.find(pp => pp.personId === p.id)) np.push({ personId: p.id, required: false }) }); setParticipants(np) }
  const clearAll = () => { setParticipants([]); setResults([]); setHasSearched(false) }

  const handleSearch = () => {
    if (participants.length === 0) return; setIsSearching(true); setHasSearched(true)
    setTimeout(() => {
      const r = findSlots(participants.map(p => p.personId), participants.filter(p => p.required).map(p => p.personId), duration, new Date(searchFrom + 'T00:00:00'), new Date(searchTo + 'T23:59:59'), events, workingDays, timeStart, timeEnd, tentBusy, maxResults, exclusions, timeBlocks)
      setResults(r); setIsSearching(false)
    }, 300)
  }

  const handleViewInCal = (slot: MeetingSlot) => {
    setCalInitialWeek(new Date(slot.start))
    setCalInitialPeople([...slot.availableParticipants, ...slot.unavailableParticipants])
    setView('calendar')
  }

  const viewTitles: Record<View, string> = { search: t('nav.search'), calendar: t('nav.calendar'), people: t('people.title'), settings: t('settings.title') }

  return (
    <div className="ms-app">
      <aside className="ms-sidebar">
        <div className="ms-logo"><h1>MeetingSlot</h1><p>{t('app.subtitle')}</p></div>
        <nav className="ms-nav">
          {(['search', 'calendar', 'people', 'settings'] as View[]).map(v => (
            <button key={v} className={`ms-nav-item ${view === v ? 'active' : ''}`} onClick={() => setView(v)}>{NavIcons[v]}<span>{t(`nav.${v}`)}</span></button>
          ))}
        </nav>
        <div className="ms-sidebar-footer">
          <div className="ms-lang-toggle">
            <button className={`ms-lang-btn ${locale === 'es' ? 'active' : ''}`} onClick={() => setLocale('es')}>ES</button>
            <button className={`ms-lang-btn ${locale === 'en' ? 'active' : ''}`} onClick={() => setLocale('en')}>EN</button>
          </div>
        </div>
      </aside>
      <div className="ms-mobile-nav">
        {(['search', 'calendar', 'people', 'settings'] as View[]).map(v => (
          <button key={v} className={`ms-mobile-nav-btn ${view === v ? 'active' : ''}`} onClick={() => setView(v)}>{NavIcons[v]}<span>{t(`nav.${v}`)}</span></button>
        ))}
      </div>
      <main className="ms-main">
        <div className="ms-header">
          <h2>{viewTitles[view]}</h2>
          {view === 'search' && participants.length > 0 && <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{participants.length} {t('search.participants').toLowerCase()}</span>}
        </div>
        <div className="ms-content">
          {view === 'search' && (
            <div className="ms-search-layout">
              <div><div className="ms-panel">
                <ParticipantSelector selected={participants} onAdd={addParticipant} onRemove={removeParticipant} onToggleReq={toggleRequired} onAddDept={addDepartment} t={t} />
                <div className="ms-filters">
                  <div className="ms-row">
                    <div><label className="ms-label">{t('search.from')}</label><input className="ms-input" type="date" value={searchFrom} onChange={e => setSearchFrom(e.target.value)} /></div>
                    <div><label className="ms-label">{t('search.to')}</label><input className="ms-input" type="date" value={searchTo} onChange={e => setSearchTo(e.target.value)} /></div>
                  </div>
                  <div><label className="ms-label">{t('search.duration')}</label>
                    <div style={{ display: 'flex', gap: 4, marginBottom: 5, flexWrap: 'wrap' }}>
                      {[15, 30, 45, 60, 90, 120].map(m => (
                        <button key={m} onClick={() => setDuration(m)} style={{ padding: '8px 10px', fontSize: 10, fontWeight: duration === m ? 700 : 500, fontFamily: 'var(--font-body)', border: '1px solid ' + (duration === m ? 'var(--ink)' : 'var(--border)'), background: duration === m ? 'var(--ink)' : 'none', color: duration === m ? 'white' : 'var(--ink-light)', cursor: 'pointer', transition: 'color .1s, border-color .1s, background .1s' }}>
                          {m < 60 ? m + 'm' : m === 60 ? '1h' : m === 90 ? '1.5h' : m / 60 + 'h'}
                        </button>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <input className="ms-input" type="number" min={15} max={480} step={15} value={duration} onChange={e => { const v = Math.max(15, Math.min(480, Number(e.target.value))); setDuration(v) }} style={{ width: 70, textAlign: 'center' }} />
                      <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{duration >= 60 ? (duration % 60 === 0 ? duration / 60 + 'h' : (duration / 60).toFixed(1) + 'h') : 'min'} — {Math.floor(duration / 60) > 0 ? Math.floor(duration / 60) + 'h ' : ''}{duration % 60 > 0 ? duration % 60 + 'min' : ''}</span>
                    </div>
                  </div>
                  <div><label className="ms-label">{t('search.timeRange')}</label>
                    <div className="ms-row"><input className="ms-input" type="time" value={timeStart} onChange={e => setTimeStart(e.target.value)} /><input className="ms-input" type="time" value={timeEnd} onChange={e => setTimeEnd(e.target.value)} /></div>
                  </div>
                  <label className="ms-checkbox-row"><input type="checkbox" checked={workingDays} onChange={e => setWorkingDays(e.target.checked)} />{t('search.workingDays')}</label>
                  <label className="ms-checkbox-row"><input type="checkbox" checked={tentBusy} onChange={e => setTentBusy(e.target.checked)} />{t('search.tentative')}</label>
                  <div><label className="ms-label">{t('search.maxResults')}</label>
                    <select className="ms-select" value={maxResults} onChange={e => setMaxResults(Number(e.target.value))}>{[5, 10, 15, 20].map(n => <option key={n} value={n}>{n}</option>)}</select>
                  </div>
                </div>
                <div className="ms-btn-row">
                  <button className="ms-search-btn" onClick={handleSearch} disabled={participants.length === 0 || isSearching}>{isSearching ? t('search.searching') : t('search.button')}</button>
                  {participants.length > 0 && <button className="ms-clear-btn" onClick={clearAll}>{t('search.clear')}</button>}
                </div>
              </div></div>
              <div><div className="ms-panel" style={{ minHeight: 320 }}>
                <div className="ms-panel-title">{t('results.title')} {hasSearched && results.length > 0 && <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 400, color: 'var(--ink-muted)', marginLeft: 6 }}>({results.length})</span>}</div>
                {!hasSearched ? <div className="ms-results-empty"><div className="icon">◎</div><p>{t('results.noSearch')}</p></div>
                  : results.length === 0 ? <div className="ms-results-empty"><div className="icon">∅</div><p>{t('results.empty')}</p><p style={{ marginTop: 5, fontSize: 11 }}>{t('results.emptyHint')}</p></div>
                    : <div className="ms-results-scroll">{results.map((s, i) => <ResultCard key={i} slot={s} locale={locale} t={t} onViewInCal={handleViewInCal} />)}</div>}
              </div></div>
            </div>
          )}
          {view === 'calendar' && <CalendarView events={events} locale={locale} t={t} highlightSlots={results} initialPeople={calInitialPeople} initialWeek={calInitialWeek} />}
          {view === 'people' && <PeopleView t={t} locale={locale} />}
          {view === 'settings' && <SettingsView locale={locale} setLocale={setLocale} t={t} exclusions={exclusions} onAddExclusion={ex => setExclusions(prev => [...prev, ex])} onRemoveExclusion={id => setExclusions(prev => prev.filter(e => e.id !== id))} timeBlocks={timeBlocks} onAddTimeBlock={tb => setTimeBlocks(prev => [...prev, tb])} onRemoveTimeBlock={id => setTimeBlocks(prev => prev.filter(tb => tb.id !== id))} />}
        </div>
      </main>
    </div>
  )
}
