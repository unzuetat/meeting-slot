import type { View } from '../types'

export const NavIcons: Record<View, React.ReactNode> = {
  search: (
    <svg className="ms-nav-icon" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="8" cy="8" r="5.5" />
      <path d="M12 12l4 4" />
    </svg>
  ),
  calendar: (
    <svg className="ms-nav-icon" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="3" width="14" height="13" rx="0" />
      <path d="M2 7h14M6 1v4M12 1v4" />
    </svg>
  ),
  people: (
    <svg className="ms-nav-icon" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="9" cy="6" r="3" />
      <path d="M3 16c0-3 2.5-5 6-5s6 2 6 5" />
    </svg>
  ),
  settings: (
    <svg className="ms-nav-icon" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="9" cy="9" r="2.5" />
      <path d="M9 1v2.5M9 14.5V17M1 9h2.5M14.5 9H17M3.3 3.3l1.8 1.8M12.9 12.9l1.8 1.8M3.3 14.7l1.8-1.8M12.9 5.1l1.8-1.8" />
    </svg>
  ),
}
