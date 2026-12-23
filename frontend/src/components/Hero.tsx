import { useEffect, useRef, useState } from 'react'
import { HERO, RESUME } from '../content'
import { startAssistantCall } from './AssistantLauncher'

const LEFT_PATH = 'M -140 30 C 150 -40, 300 290, 470 285 S 560 262, 612 262'
const RIGHT_PATH = 'M 828 262 C 960 262, 1080 258, 1200 210 S 1400 130, 1560 100'
const BARS = Array.from({ length: 26 }, (_, i) => {
  const envelope = Math.exp(-(((i - 12.5) / 8) ** 2))
  return Math.round(10 + 50 * envelope * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.3))))
})
const SPEED = 46 // units per second the text travels along the curve

/** True when the visitor has not asked the system to reduce motion. */
function useMotionAllowed() {
  const [allowed, setAllowed] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setAllowed(!query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return allowed
}

/** Text that travels along a curve: a messy question goes into the pill and a clean answer comes out. */
function HeroArt({ moving, callable }: { moving: boolean; callable: boolean }) {
  const messy = useRef<SVGTextElement>(null)
  const messyPath = useRef<SVGTextPathElement>(null)
  const clean = useRef<SVGTextElement>(null)
  const cleanPath = useRef<SVGTextPathElement>(null)

  useEffect(() => {
    if (!moving) return
    let frame = 0
    const start = performance.now()
    const place = (text: SVGTextElement | null, path: SVGTextPathElement | null, distance: number) => {
      if (!text || !path) return
      const one = text.getComputedTextLength() / 3 // the text is written three times
      if (one > 0) path.setAttribute('startOffset', String(-one + (distance % one)))
    }
    const tick = (now: number) => {
      const distance = ((now - start) / 1000) * SPEED
      place(messy.current, messyPath.current, distance)
      place(clean.current, cleanPath.current, distance)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [moving])

  // Reduced motion: one still copy, the messy text ending at the pill and the clean text starting from it.
  const messyText = moving ? HERO.messy.repeat(3) : HERO.messy
  const cleanText = moving ? HERO.clean.repeat(3) : HERO.clean

  return (
    <svg className="hero-art" viewBox="0 0 1440 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <path id="path-left" d={LEFT_PATH} />
        <path id="path-right" d={RIGHT_PATH} />
      </defs>

      <text ref={messy} className="ribbon-messy" dy="0.35em">
        <textPath ref={messyPath} href="#path-left" {...(moving ? { startOffset: 0 } : { startOffset: '100%', textAnchor: 'end' })}>
          {messyText}
        </textPath>
      </text>

      <path d={RIGHT_PATH} className="ribbon-band" />
      <text ref={clean} className="ribbon-clean" dy="0.35em">
        <textPath ref={cleanPath} href="#path-right" startOffset={0}>
          {cleanText}
        </textPath>
      </text>

      {/* The sound-wave pill starts a call. Keyboard and screen reader users get the button above instead. */}
      <g transform="translate(610 220)" className={callable ? 'pill-call' : undefined} onClick={callable ? startAssistantCall : undefined}>
        <rect className="pill-box" x="2" y="2" width="216" height="80" rx="40" />
        {BARS.map((h, i) => (
          <rect
            key={i}
            className="pill-bar"
            x={26 + i * 6.6}
            y={42 - h / 2}
            width="3.2"
            height={h}
            rx="1.6"
            style={{ animationDelay: `${(i % 9) * -0.18}s` }}
          />
        ))}
      </g>

      {/* Dhruv leans on the pill: his elbow rests on its top edge. */}
      <image className="hero-character" href="/dhruv-character.webp" x="571" y="136" width="92" height="236" />
    </svg>
  )
}

export default function Hero({ assistant }: { assistant: boolean }) {
  const moving = useMotionAllowed()
  const hasResume = __HAS_RESUME__
  return (
    <section className="hero" aria-labelledby="hero-title">
      <h1 id="hero-title">
        <span className="muted">{HERO.muted}</span>{' '}
        <span className="strong">
          {HERO.strong}
          <svg viewBox="0 0 300 22" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d="M3 14c40-9 70 6 110-1s70-8 100-2 60-4 84-3" />
          </svg>
        </span>
      </h1>
      <p className="hero-sub">{HERO.sub}</p>
      <div className="btn-row">
        {assistant && <button className="btn primary" onClick={startAssistantCall}>Talk to my AI assistant</button>}
        <a className={assistant ? 'btn' : 'btn primary'} href={HERO.primary.href}>{HERO.primary.label}</a>
        <a className="btn" href={HERO.secondary.href}>{HERO.secondary.label}</a>
        {hasResume && <a className="btn" href={RESUME.href} download>{RESUME.label}</a>}
      </div>
      <p className="tag tag-green hero-tag"><span aria-hidden="true">✓</span> Messy question, clean answer</p>
      <HeroArt moving={moving} callable={assistant} />
    </section>
  )
}
