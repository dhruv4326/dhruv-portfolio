import { useState } from 'react'
import { CONTACT, NAV, SITE } from '../content'

export default function Nav() {
  const [open, setOpen] = useState(false)
  return (
    <header className="nav-wrap">
      <nav className="nav" aria-label="Main">
        <a className="brand" href="#top" aria-label={`${SITE.name}, back to top`}>
          <svg viewBox="0 0 28 24" aria-hidden="true" focusable="false">
            {[4, 10, 16, 22].map((x, i) => (
              <rect key={x} x={x - 1.5} y={12 - [5, 10, 7, 3][i]} width="3" height={[10, 20, 14, 6][i]} rx="1.5" />
            ))}
          </svg>
          {SITE.short}
        </a>
        <button className="nav-toggle" aria-expanded={open} aria-controls="nav-links" onClick={() => setOpen(!open)}>
          {open ? 'Close' : 'Menu'}
        </button>
        <ul id="nav-links" className={open ? 'open' : ''}>
          {NAV.map((item) => (
            <li key={item.href}>
              <a href={item.href} onClick={() => setOpen(false)}>{item.label}</a>
            </li>
          ))}
        </ul>
        <a className="btn primary nav-cta" href={`mailto:${CONTACT.email}`}>Email me</a>
      </nav>
    </header>
  )
}
