import { useState, useEffect, useMemo, useRef } from 'react'
import type { Department, ParticipantSelection } from '../types'
import { people, getInitials } from '../data/people'
import { departments, deptColors } from '../data/constants'

interface Props {
  selected: ParticipantSelection[]
  onAdd: (id: string) => void
  onRemove: (id: string) => void
  onToggleReq: (id: string) => void
  onAddDept: (d: Department) => void
  t: (k: string) => string
}

export function ParticipantSelector({ selected, onAdd, onRemove, onToggleReq, onAddDept, t }: Props) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const selectedIds = new Set(selected.map((s) => s.personId))

  const filtered = useMemo(() => {
    if (!query) return people
    const q = query.toLowerCase()
    return people.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q)
    )
  }, [query])

  const grouped = useMemo(
    () =>
      departments
        .map((d) => ({ dept: d, items: filtered.filter((p) => p.department === d) }))
        .filter((g) => g.items.length > 0),
    [filtered]
  )

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  return (
    <div>
      <label className="ms-label">{t('search.participants')}</label>
      <div className="ms-dept-quick">
        {departments.map((d) => (
          <button
            key={d}
            className="ms-dept-quick-btn"
            onClick={() => onAddDept(d)}
            style={{ borderColor: deptColors[d] + '44', color: deptColors[d] }}
          >
            {d}
          </button>
        ))}
      </div>
      <div className="ms-chips">
        {selected.map((sel) => {
          const person = people.find((p) => p.id === sel.personId)
          if (!person) return null
          return (
            <span key={sel.personId} className="ms-chip">
              <span className="ms-chip-avatar" style={{ background: deptColors[person.department] }}>
                {getInitials(person.name)}
              </span>
              <span style={{ fontSize: 10 }}>{person.name.split(' ')[0]}</span>
              <span
                className={`ms-chip-req ${sel.required ? 'required' : 'optional'}`}
                onClick={() => onToggleReq(sel.personId)}
              >
                {sel.required ? t('search.required') : t('search.optional')}
              </span>
              <span className="ms-chip-remove" onClick={() => onRemove(sel.personId)}>
                ×
              </span>
            </span>
          )
        })}
      </div>
      <div className="ms-dropdown" ref={ref}>
        <input
          className="ms-input"
          placeholder={t('search.placeholder')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setOpen(true)}
        />
        {open && (
          <div className="ms-dropdown-list">
            {grouped.map((g) => (
              <div key={g.dept} className="ms-dropdown-group">
                <div className="ms-dropdown-group-label" style={{ color: deptColors[g.dept] }}>
                  {g.dept}
                </div>
                {g.items.map((p) => {
                  const al = selectedIds.has(p.id)
                  return (
                    <div
                      key={p.id}
                      className={`ms-dropdown-item ${al ? 'disabled' : ''}`}
                      onClick={() => {
                        if (!al) {
                          onAdd(p.id)
                          setQuery('')
                        }
                      }}
                    >
                      <span
                        style={{
                          background: deptColors[p.department],
                          width: 22,
                          height: 22,
                          fontSize: 8,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'white',
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        {getInitials(p.name)}
                      </span>
                      <div>
                        <div className="ms-dropdown-item-name">{p.name}</div>
                        <div className="ms-dropdown-item-role">{p.role}</div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
