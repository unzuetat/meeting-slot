import { useState } from 'react'
import type { Locale, MeetingSlot } from '../types'
import { people, getInitials } from '../data/people'
import { deptColors } from '../data/constants'

interface Props {
  slot: MeetingSlot
  locale: Locale
  t: (k: string) => string
  onViewInCal: (s: MeetingSlot) => void
}

function fmtDate(d: Date, locale: Locale) {
  return d.toLocaleDateString(locale === 'es' ? 'es-ES' : 'en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

function fmtTime(d: Date) {
  return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false })
}

export function ResultCard({ slot, locale, t, onViewInCal }: Props) {
  const [copied, setCopied] = useState(false)
  const sc = slot.score >= 90 ? 'perfect' : slot.score >= 70 ? 'good' : 'low'

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation()
    const avN = slot.availableParticipants.map((id) => people.find((p) => p.id === id)?.name || id)
    const unN = slot.unavailableParticipants.map((id) => people.find((p) => p.id === id)?.name || id)
    const text = [
      `Reunión: ${fmtDate(slot.start, locale)} ${fmtTime(slot.start)}–${fmtTime(slot.end)}`,
      `Disponibles (${avN.length}/${slot.totalCount}): ${avN.join(', ')}`,
      unN.length > 0 ? `No disponibles: ${unN.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join('\n')
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="ms-result-card" onClick={() => onViewInCal(slot)}>
      <div className="ms-result-top">
        <div>
          <span className="ms-result-date">{fmtDate(slot.start, locale)}</span>
          <span className="ms-result-time">
            {fmtTime(slot.start)}–{fmtTime(slot.end)}
          </span>
        </div>
        <span className={`ms-result-score ${sc}`}>{slot.score}</span>
      </div>
      <div className="ms-result-bar">
        <div className={`ms-result-bar-fill ${sc}`} style={{ width: `${slot.score}%` }} />
      </div>
      <div className="ms-result-people">
        {slot.availableParticipants.map((id) => {
          const p = people.find((pp) => pp.id === id)
          if (!p) return null
          return (
            <div key={id} className="ms-result-person" style={{ background: deptColors[p.department] }}>
              {getInitials(p.name)}
              <span className="tooltip">{p.name}</span>
            </div>
          )
        })}
        {slot.unavailableParticipants.map((id) => {
          const p = people.find((pp) => pp.id === id)
          if (!p) return null
          return (
            <div key={id} className="ms-result-person unavailable" style={{ background: deptColors[p.department] }}>
              {getInitials(p.name)}
              <span className="tooltip">{p.name} ✗</span>
            </div>
          )
        })}
      </div>
      {slot.warnings.length > 0 && (
        <div className="ms-result-warning">
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            style={{ width: 12, height: 12, flexShrink: 0 }}
          >
            <path d="M8 1L1 14h14L8 1z" />
            <path d="M8 6v4M8 11.5v.5" />
          </svg>
          <span>
            {slot.warnings.join(', ')}: {t('results.suspect')}
          </span>
        </div>
      )}
      <div className="ms-result-footer">
        <span className="ms-result-count">
          {slot.availableCount} {t('results.of')} {slot.totalCount} {t('results.available')}
        </span>
        <div className="ms-result-actions">
          <button
            className="ms-view-btn"
            onClick={(e) => {
              e.stopPropagation()
              onViewInCal(slot)
            }}
          >
            {t('results.viewCal')}
          </button>
          <button className={`ms-copy-btn ${copied ? 'copied' : ''}`} onClick={handleCopy}>
            {copied ? t('results.copied') : t('results.copy')}
          </button>
        </div>
      </div>
    </div>
  )
}
