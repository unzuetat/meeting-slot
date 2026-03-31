import { useState, useEffect, useMemo, useRef } from 'react'
import type { Department, Locale, DateExclusion, TimeBlock } from '../types'
import { people, getInitials } from '../data/people'
import { holidays } from '../data/holidays'
import { departments, deptColors } from '../data/constants'

interface Props {
  locale: Locale
  setLocale: (l: Locale) => void
  t: (k: string) => string
  exclusions: DateExclusion[]
  onAddExclusion: (e: DateExclusion) => void
  onRemoveExclusion: (id: string) => void
  timeBlocks: TimeBlock[]
  onAddTimeBlock: (tb: TimeBlock) => void
  onRemoveTimeBlock: (id: string) => void
}

function fmtDate(d: Date, locale: Locale) {
  return d.toLocaleDateString(locale === 'es' ? 'es-ES' : 'en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

export function SettingsView({
  locale,
  setLocale,
  t,
  exclusions,
  onAddExclusion,
  onRemoveExclusion,
  timeBlocks,
  onAddTimeBlock,
  onRemoveTimeBlock,
}: Props) {
  const [exLabel, setExLabel] = useState('')
  const [exStart, setExStart] = useState('')
  const [exEnd, setExEnd] = useState('')
  const handleAdd = () => {
    if (!exLabel || !exStart || !exEnd) return
    onAddExclusion({ id: Date.now().toString(), start: exStart, end: exEnd, label: exLabel })
    setExLabel('')
    setExStart('')
    setExEnd('')
  }

  const [tbLabel, setTbLabel] = useState('')
  const [tbStart, setTbStart] = useState('10:00')
  const [tbEnd, setTbEnd] = useState('10:30')
  const [tbDays, setTbDays] = useState<number[]>([])
  const [tbPersonIds, setTbPersonIds] = useState<string[]>([])
  const [tbDeptIds, setTbDeptIds] = useState<Department[]>([])
  const toggleDay = (d: number) => setTbDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]))
  const toggleDept = (d: Department) =>
    setTbDeptIds((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]))
  const togglePerson = (id: string) =>
    setTbPersonIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  const [showPeoplePicker, setShowPeoplePicker] = useState(false)
  const [tbSearch, setTbSearch] = useState('')
  const pickerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setShowPeoplePicker(false)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const handleAddTb = () => {
    if (!tbLabel || !tbStart || !tbEnd) return
    onAddTimeBlock({
      id: Date.now().toString(),
      label: tbLabel,
      timeStart: tbStart,
      timeEnd: tbEnd,
      days: tbDays,
      personIds: tbPersonIds,
      deptIds: tbDeptIds,
    })
    setTbLabel('')
    setTbStart('10:00')
    setTbEnd('10:30')
    setTbDays([])
    setTbPersonIds([])
    setTbDeptIds([])
  }

  const presets = [
    { label: locale === 'es' ? 'Almuerzo' : 'Lunch', ts: '10:00', te: '10:30', days: [] as number[], pIds: [] as string[], dIds: [] as Department[] },
    { label: locale === 'es' ? 'Almuerzo largo jue' : 'Long lunch Thu', ts: '10:00', te: '11:00', days: [4], pIds: [], dIds: [] as Department[] },
    { label: locale === 'es' ? 'Comida' : 'Lunch break', ts: '14:00', te: '15:00', days: [], pIds: [], dIds: [] as Department[] },
  ]
  const applyPreset = (p: (typeof presets)[0]) => {
    setTbLabel(p.label)
    setTbStart(p.ts)
    setTbEnd(p.te)
    setTbDays(p.days)
    setTbPersonIds(p.pIds)
    setTbDeptIds(p.dIds)
  }

  const dayNames = [
    { n: 1, l: t('day.1') },
    { n: 2, l: t('day.2') },
    { n: 3, l: t('day.3') },
    { n: 4, l: t('day.4') },
    { n: 5, l: t('day.5') },
  ]

  const scopeSummary = (tb: TimeBlock) => {
    if (tb.personIds.length === 0 && tb.deptIds.length === 0) return t('settings.tb.all')
    const parts: string[] = []
    tb.deptIds.forEach((d) => parts.push(t(`dept.${d}`)))
    tb.personIds.forEach((id) => {
      const p = people.find((pp) => pp.id === id)
      if (p) parts.push(p.name.split(' ')[0])
    })
    return parts.join(', ')
  }

  const daysLabel = (days: number[]) =>
    days.length === 0
      ? t('settings.tb.everyday')
      : days.map((d) => dayNames.find((dn) => dn.n === d)?.l || d).join(', ')

  const filteredPeople = useMemo(() => {
    if (!tbSearch) return people
    const q = tbSearch.toLowerCase()
    return people.filter((p) => p.name.toLowerCase().includes(q) || p.department.toLowerCase().includes(q))
  }, [tbSearch])

  const scopeCount = tbPersonIds.length + tbDeptIds.length

  return (
    <div>
      <div className="ms-settings-section">
        <h3>{t('settings.language')}</h3>
        <div className="ms-lang-toggle" style={{ width: 150 }}>
          <button className={`ms-lang-btn ${locale === 'es' ? 'active' : ''}`} onClick={() => setLocale('es')}>
            Español
          </button>
          <button className={`ms-lang-btn ${locale === 'en' ? 'active' : ''}`} onClick={() => setLocale('en')}>
            English
          </button>
        </div>
      </div>

      <div className="ms-settings-section">
        <h3>{t('settings.timeBlocks')}</h3>
        <p style={{ fontSize: 11, color: 'var(--ink-muted)', marginBottom: 12, lineHeight: 1.5 }}>
          {t('settings.timeBlocks.hint')}
        </p>
        <div style={{ display: 'flex', gap: 4, marginBottom: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '.3px', alignSelf: 'center', marginRight: 4 }}>
            {t('settings.tb.preset')}:
          </span>
          {presets.map((p, i) => (
            <button key={i} className="ms-dept-quick-btn" onClick={() => applyPreset(p)} style={{ fontSize: 9 }}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="ms-tb-form">
          <div>
            <label className="ms-label">{t('settings.tb.label')}</label>
            <input className="ms-input" style={{ width: 120 }} value={tbLabel} onChange={(e) => setTbLabel(e.target.value)} placeholder={locale === 'es' ? 'Ej: Almuerzo' : 'E.g. Lunch'} />
          </div>
          <div>
            <label className="ms-label">{t('settings.tb.from')}</label>
            <input className="ms-input" type="time" value={tbStart} onChange={(e) => setTbStart(e.target.value)} style={{ width: 90 }} />
          </div>
          <div>
            <label className="ms-label">{t('settings.tb.to')}</label>
            <input className="ms-input" type="time" value={tbEnd} onChange={(e) => setTbEnd(e.target.value)} style={{ width: 90 }} />
          </div>
          <button className="ms-excl-add-btn" onClick={handleAddTb} style={{ alignSelf: 'flex-end' }}>
            + {t('settings.tb.add')}
          </button>
        </div>
        <div style={{ display: 'flex', gap: 3, marginBottom: 8, alignItems: 'center' }}>
          <span className="ms-label" style={{ marginBottom: 0, marginRight: 4 }}>{t('settings.tb.days')}:</span>
          {dayNames.map((d) => (
            <button
              key={d.n}
              onClick={() => toggleDay(d.n)}
              style={{
                padding: '3px 7px', fontSize: 10, fontWeight: 600, fontFamily: 'var(--font-body)',
                border: '1px solid var(--border)', cursor: 'pointer', transition: 'all .1s',
                background: tbDays.includes(d.n) ? 'var(--ink)' : 'none',
                color: tbDays.includes(d.n) ? 'white' : 'var(--ink-light)',
              }}
            >
              {d.l}
            </button>
          ))}
          <span style={{ fontSize: 9, color: 'var(--ink-muted)', marginLeft: 4 }}>
            {tbDays.length === 0 ? `(= ${t('settings.tb.everyday')})` : ''}
          </span>
        </div>
        <div style={{ marginBottom: 12 }}>
          <span className="ms-label">
            {t('settings.tb.scope')}: {scopeCount === 0 ? t('settings.tb.all') : ''}
          </span>
          <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', marginBottom: 6 }}>
            {departments.map((d) => (
              <button
                key={d}
                onClick={() => toggleDept(d)}
                style={{
                  padding: '3px 8px', fontSize: 9, fontWeight: 600, fontFamily: 'var(--font-body)',
                  border: '1px solid ' + (tbDeptIds.includes(d) ? deptColors[d] : 'var(--border)'),
                  cursor: 'pointer', transition: 'all .1s', textTransform: 'uppercase', letterSpacing: '.2px',
                  background: tbDeptIds.includes(d) ? deptColors[d] : 'none',
                  color: tbDeptIds.includes(d) ? 'white' : deptColors[d],
                }}
              >
                {t(`dept.${d}`)}
              </button>
            ))}
          </div>
          <div style={{ position: 'relative' }} ref={pickerRef}>
            <input
              className="ms-input"
              placeholder={locale === 'es' ? '+ Añadir personas individuales…' : '+ Add individual people…'}
              value={tbSearch}
              onChange={(e) => { setTbSearch(e.target.value); setShowPeoplePicker(true) }}
              onFocus={() => setShowPeoplePicker(true)}
              style={{ fontSize: 11 }}
            />
            {showPeoplePicker && (
              <div className="ms-dropdown-list" style={{ maxHeight: 160 }}>
                {filteredPeople.map((p) => {
                  const sel = tbPersonIds.includes(p.id)
                  return (
                    <div key={p.id} className="ms-dropdown-item" onClick={() => { togglePerson(p.id); setTbSearch('') }}>
                      <span style={{ background: deptColors[p.department], width: 18, height: 18, fontSize: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, flexShrink: 0 }}>
                        {getInitials(p.name)}
                      </span>
                      <span style={{ fontSize: 11, fontWeight: sel ? 600 : 400 }}>{p.name}</span>
                      {sel && <span style={{ marginLeft: 'auto', color: 'var(--green)', fontSize: 11, fontWeight: 700 }}>✓</span>}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
          {tbPersonIds.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, marginTop: 5 }}>
              {tbPersonIds.map((id) => {
                const p = people.find((pp) => pp.id === id)
                if (!p) return null
                return (
                  <span key={id} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, padding: '1px 6px 1px 1px', border: '1px solid var(--border)', fontSize: 10, background: 'var(--bg)' }}>
                    <span style={{ background: deptColors[p.department], width: 16, height: 16, fontSize: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700 }}>
                      {getInitials(p.name)}
                    </span>
                    {p.name.split(' ')[0]}
                    <span style={{ cursor: 'pointer', color: 'var(--ink-muted)', fontSize: 11 }} onClick={() => togglePerson(id)}>×</span>
                  </span>
                )
              })}
            </div>
          )}
        </div>
        {timeBlocks.length === 0 ? (
          <p className="ms-excl-empty">{t('settings.tb.none')}</p>
        ) : (
          <div className="ms-excl-list">
            {timeBlocks.map((tb) => (
              <div key={tb.id} className="ms-excl-item" style={{ flexWrap: 'wrap', gap: 6 }}>
                <span style={{ width: 8, height: 8, background: tb.personIds.length === 0 && tb.deptIds.length === 0 ? 'var(--ink)' : tb.deptIds.length > 0 ? deptColors[tb.deptIds[0]] : 'var(--accent)', flexShrink: 0 }} />
                <span className="ms-excl-item-label" style={{ fontWeight: 600 }}>{tb.label}</span>
                <span className="ms-excl-item-dates">{tb.timeStart}–{tb.timeEnd}</span>
                <span style={{ fontSize: 10, color: 'var(--ink-muted)' }}>{daysLabel(tb.days)}</span>
                <span style={{ fontSize: 9, padding: '1px 5px', background: 'var(--bg-selected)', color: 'var(--ink-light)', fontWeight: 600, letterSpacing: '.2px' }}>
                  {scopeSummary(tb)}
                </span>
                <button className="ms-excl-remove" onClick={() => onRemoveTimeBlock(tb.id)}>{t('settings.remove')}</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="ms-settings-section">
        <h3>{t('settings.exclusions')}</h3>
        <div className="ms-excl-form">
          <div>
            <label className="ms-label">{t('settings.label')}</label>
            <input className="ms-input" style={{ width: 140 }} value={exLabel} onChange={(e) => setExLabel(e.target.value)} placeholder={locale === 'es' ? 'Ej: Freeze' : 'E.g. Freeze'} />
          </div>
          <div>
            <label className="ms-label">{t('search.from')}</label>
            <input className="ms-input" type="date" value={exStart} onChange={(e) => setExStart(e.target.value)} />
          </div>
          <div>
            <label className="ms-label">{t('search.to')}</label>
            <input className="ms-input" type="date" value={exEnd} onChange={(e) => setExEnd(e.target.value)} />
          </div>
          <button className="ms-excl-add-btn" onClick={handleAdd}>+ {t('settings.addExclusion')}</button>
        </div>
        {exclusions.length === 0 ? (
          <p className="ms-excl-empty">{t('settings.noExclusions')}</p>
        ) : (
          <div className="ms-excl-list">
            {exclusions.map((ex) => (
              <div key={ex.id} className="ms-excl-item">
                <span className="ms-excl-item-label">{ex.label}</span>
                <span className="ms-excl-item-dates">{ex.start} → {ex.end}</span>
                <button className="ms-excl-remove" onClick={() => onRemoveExclusion(ex.id)}>{t('settings.remove')}</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="ms-settings-section">
        <h3>{t('settings.holidays')} ({holidays.length})</h3>
        <div className="ms-holiday-list">
          {holidays.map((h, i) => (
            <div key={i} className="ms-holiday-item">
              <span className="ms-holiday-date">{fmtDate(h.date, locale)}</span>
              <span className="ms-holiday-name">{locale === 'es' ? h.name : h.nameEn}</span>
              <span className={`ms-holiday-scope ${h.scope}`}>
                {h.scope === 'national' ? t('settings.national') : t('settings.regional')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
