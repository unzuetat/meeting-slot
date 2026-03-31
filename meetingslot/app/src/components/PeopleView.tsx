import { useState, useMemo } from 'react'
import type { Department, Locale } from '../types'
import { people, getInitials } from '../data/people'
import { departments, deptColors, deptColorsBg } from '../data/constants'

interface Props {
  t: (k: string) => string
  locale: Locale
}

export function PeopleView({ t }: Props) {
  const [dept, setDept] = useState<Department | 'all'>('all')
  const filtered = dept === 'all' ? people : people.filter((p) => p.department === dept)
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: people.length }
    departments.forEach((d) => {
      c[d] = people.filter((p) => p.department === d).length
    })
    return c
  }, [])

  return (
    <div>
      <div className="ms-people-filters">
        <button
          className={`ms-dept-btn ${dept === 'all' ? 'active' : ''}`}
          onClick={() => setDept('all')}
          style={dept === 'all' ? { background: 'var(--ink)', borderColor: 'var(--ink)' } : {}}
        >
          {t('people.all')} ({counts.all})
        </button>
        {departments.map((d) => (
          <button
            key={d}
            className={`ms-dept-btn ${dept === d ? 'active' : ''}`}
            onClick={() => setDept(d)}
            style={dept === d ? { background: deptColors[d], borderColor: deptColors[d] } : {}}
          >
            {t(`dept.${d}`)} ({counts[d]})
          </button>
        ))}
      </div>
      <div className="ms-people-grid">
        {filtered.map((p) => (
          <div key={p.id} className="ms-person-card">
            <div className="ms-person-avatar" style={{ background: deptColors[p.department] }}>
              {getInitials(p.name)}
            </div>
            <div className="ms-person-info">
              <h3>{p.name}</h3>
              <p>{p.role}</p>
            </div>
            <span
              className="ms-person-dept"
              style={{ background: deptColorsBg[p.department], color: deptColors[p.department] }}
            >
              {p.department}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
