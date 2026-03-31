import { useState, useEffect, useMemo } from 'react'
import type { CalendarEvent, Locale, MeetingSlot } from '../types'
import { people, getInitials } from '../data/people'
import { deptColors } from '../data/constants'
import { addDays, getMonday, isSameDay } from '../utils/dates'
import { isHoliday } from '../data/holidays'

interface Props {
  events: CalendarEvent[]
  locale: Locale
  t: (k: string) => string
  highlightSlots: MeetingSlot[]
  initialPeople?: string[]
  initialWeek?: Date
}

function fmtDate(d: Date, locale: Locale) {
  return d.toLocaleDateString(locale === 'es' ? 'es-ES' : 'en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

export function CalendarView({ events, locale, t, highlightSlots, initialPeople, initialWeek }: Props) {
  const [weekStart, setWeekStart] = useState(() => {
    if (initialWeek) return getMonday(initialWeek)
    const now = new Date()
    const d = new Date(now)
    d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7))
    return getMonday(d)
  })
  const [selectedPeople, setSelectedPeople] = useState<string[]>(initialPeople || ['pmo-01', 'pmo-02', 'dat-01'])

  useEffect(() => {
    if (initialWeek) setWeekStart(getMonday(initialWeek))
  }, [initialWeek])
  useEffect(() => {
    if (initialPeople && initialPeople.length > 0) setSelectedPeople(initialPeople)
  }, [initialPeople])

  const hours = Array.from({ length: 10 }, (_, i) => i + 8)
  const days = Array.from({ length: 5 }, (_, i) => addDays(weekStart, i))
  const dayLabels = locale === 'es' ? ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']

  const weekEvents = useMemo(() => {
    const wEnd = addDays(weekStart, 5)
    return events.filter((e) => selectedPeople.includes(e.personId) && e.start < wEnd && e.end > weekStart)
  }, [events, weekStart, selectedPeople])

  const weekSlots = useMemo(() => {
    const wEnd = addDays(weekStart, 5)
    return highlightSlots.filter((s) => s.start < wEnd && s.end > weekStart)
  }, [highlightSlots, weekStart])

  const togglePerson = (id: string) => {
    setSelectedPeople((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]))
  }

  const goToday = () => {
    const now = new Date()
    const d = new Date(now)
    d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7))
    setWeekStart(getMonday(d))
  }

  return (
    <div>
      <div className="ms-cal-participants">
        {people.map((p) => (
          <button
            key={p.id}
            className={`ms-cal-p-btn ${selectedPeople.includes(p.id) ? 'active' : ''}`}
            onClick={() => togglePerson(p.id)}
            style={
              selectedPeople.includes(p.id)
                ? { background: deptColors[p.department], borderColor: deptColors[p.department] }
                : {}
            }
          >
            {getInitials(p.name)}
          </button>
        ))}
      </div>
      <div className="ms-cal-controls">
        <span className="ms-cal-week-label">
          {fmtDate(weekStart, locale)} — {fmtDate(addDays(weekStart, 4), locale)}
        </span>
        <div className="ms-cal-nav">
          <button className="ms-cal-nav-btn" onClick={() => setWeekStart(addDays(weekStart, -7))}>
            {t('calendar.prev')}
          </button>
          <button className="ms-cal-nav-btn today" onClick={goToday}>
            {t('calendar.today')}
          </button>
          <button className="ms-cal-nav-btn" onClick={() => setWeekStart(addDays(weekStart, 7))}>
            {t('calendar.next')}
          </button>
        </div>
      </div>
      {weekSlots.length > 0 && (
        <div className="ms-cal-slots-banner">
          <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="9" cy="9" r="7" />
            <path d="M9 5v4l3 2" />
          </svg>
          {t('calendar.slots')}: {weekSlots.length}
        </div>
      )}
      <div className="ms-cal-grid">
        <div className="ms-cal-corner" />
        {days.map((d, i) => {
          const hol = isHoliday(d)
          return (
            <div key={i} className={`ms-cal-day-header ${hol ? 'holiday' : ''}`}>
              {dayLabels[i]} {d.getDate()}
              {hol && <span className="hol-name">{hol.name}</span>}
            </div>
          )
        })}
        {hours.map((h) => [
          <div key={`t${h}`} className="ms-cal-time">
            {String(h).padStart(2, '0')}:00
          </div>,
          ...days.map((d, di) => {
            const hol = isHoliday(d)
            const cs = new Date(d)
            cs.setHours(h, 0, 0, 0)
            const ce = new Date(d)
            ce.setHours(h + 1, 0, 0, 0)
            const cellEv = weekEvents.filter((e) => {
              if (e.isAllDay) return e.start.toDateString() === d.toDateString() && h === 8
              return e.start < ce && e.end > cs
            })
            const cellSlots = weekSlots.filter((s) => isSameDay(s.start, d) && s.start < ce && s.end > cs)
            return (
              <div key={`c${h}-${di}`} className={`ms-cal-cell ${hol ? 'holiday-cell' : ''}`}>
                {cellSlots.map((s, si) => {
                  const topTime = Math.max(h * 60, s.start.getHours() * 60 + s.start.getMinutes())
                  const botTime = Math.min((h + 1) * 60, s.end.getHours() * 60 + s.end.getMinutes())
                  const topPx = ((topTime - h * 60) / 60) * 40
                  const heightPx = Math.max(6, ((botTime - topTime) / 60) * 40)
                  return (
                    <div key={si} className="ms-cal-slot-hl" style={{ top: topPx, height: heightPx }}>
                      <span className="ms-cal-slot-lbl">{s.score}%</span>
                    </div>
                  )
                })}
                {cellEv.slice(0, 3).map((ev, ei) => {
                  const person = people.find((p) => p.id === ev.personId)
                  const topPx = ev.isAllDay ? 0 : Math.max(0, (ev.start.getMinutes() / 60) * 40)
                  const heightPx = ev.isAllDay
                    ? 36
                    : Math.min(
                        40 - topPx,
                        ((ev.end.getTime() - Math.max(ev.start.getTime(), cs.getTime())) / 3600000) * 40
                      )
                  return (
                    <div
                      key={ev.id + ei}
                      className={`ms-cal-event ${ev.type}`}
                      style={{ top: topPx, height: Math.max(10, heightPx) }}
                      title={`${person?.name}: ${ev.title}`}
                    >
                      {person ? getInitials(person.name) : ''} {ev.title}
                    </div>
                  )
                })}
              </div>
            )
          }),
        ])}
      </div>
      <div className="ms-cal-legend">
        <div className="ms-cal-legend-item">
          <div className="ms-cal-legend-color" style={{ background: '#E8D8D8' }} /> Busy
        </div>
        <div className="ms-cal-legend-item">
          <div className="ms-cal-legend-color" style={{ background: '#FFF8E7', border: '1px dashed #B8860B' }} />{' '}
          Tentative
        </div>
        <div className="ms-cal-legend-item">
          <div className="ms-cal-legend-color" style={{ background: '#E8E0F0' }} /> Out of Office
        </div>
        {highlightSlots.length > 0 && (
          <div className="ms-cal-legend-item">
            <div
              className="ms-cal-legend-color"
              style={{ background: 'var(--slot-highlight)', borderLeft: '2px solid var(--slot-border)' }}
            />{' '}
            {t('calendar.slots')}
          </div>
        )}
      </div>
    </div>
  )
}
