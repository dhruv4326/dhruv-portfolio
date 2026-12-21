import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import {
  siClaude, siCplusplus, siDocker, siFastapi, siFlask, siGit, siGithub, siGooglegemini, siHuggingface, siLangchain,
  siLanggraph, siLivekit, siMilvus, siMistralai, siModelcontextprotocol, siPostgresql, siPostman, siPython, siQdrant,
  siSqlite, siStreamlit, siTemporal, siVercel,
} from 'simple-icons'

// Wave of app-icon tiles for the tools in the skills list. Each tile links to the tool's official site, in a new tab.
// The wave starts low at the left edge of the screen, rises behind the phone panel and comes out on its right side.
// Each tile is filled with the brand colour and a white logo; brands whose colour is black, white or too pale get a
// different tile so the logo still shows.
type Tile = { name: string; url: string; icon: { path: string; hex: string }; bg?: string; fg?: string }

const LIGHT = '#fffff0'

const TILES: Tile[] = [
  { name: 'Python', url: 'https://www.python.org', icon: siPython },
  { name: 'C++', url: 'https://isocpp.org', icon: siCplusplus },
  { name: 'Flask', url: 'https://flask.palletsprojects.com', icon: siFlask },
  { name: 'LangChain', url: 'https://www.langchain.com', icon: siLangchain, bg: LIGHT, fg: '#1c3c3c' },
  { name: 'LangGraph', url: 'https://www.langchain.com/langgraph', icon: siLanggraph, bg: '#1c3c3c', fg: '#7fc8ff' },
  { name: 'Gemini', url: 'https://ai.google.dev', icon: siGooglegemini },
  { name: 'MCP', url: 'https://modelcontextprotocol.io', icon: siModelcontextprotocol, bg: LIGHT, fg: '#000' },
  { name: 'Qdrant', url: 'https://qdrant.tech', icon: siQdrant },
  { name: 'Milvus', url: 'https://milvus.io', icon: siMilvus },
  { name: 'Streamlit', url: 'https://streamlit.io', icon: siStreamlit },
  { name: 'FastAPI', url: 'https://fastapi.tiangolo.com', icon: siFastapi },
  { name: 'PostgreSQL', url: 'https://www.postgresql.org', icon: siPostgresql },
  { name: 'Temporal', url: 'https://temporal.io', icon: siTemporal, bg: LIGHT, fg: '#000' },
  { name: 'Docker', url: 'https://www.docker.com', icon: siDocker },
  { name: 'Git', url: 'https://git-scm.com', icon: siGit },
  // These come out on the right of the phone.
  { name: 'Claude', url: 'https://www.anthropic.com/claude', icon: siClaude },
  { name: 'LiveKit', url: 'https://livekit.io', icon: siLivekit, bg: '#1f1f1f', fg: '#fff' },
  { name: 'Mistral AI', url: 'https://mistral.ai', icon: siMistralai },
  { name: 'Hugging Face', url: 'https://huggingface.co', icon: siHuggingface, fg: '#1a1a1a' },
  { name: 'Postman', url: 'https://www.postman.com', icon: siPostman },
  { name: 'GitHub', url: 'https://github.com', icon: siGithub, bg: LIGHT, fg: '#181717' },
  { name: 'SQLite', url: 'https://www.sqlite.org', icon: siSqlite },
  { name: 'Vercel', url: 'https://vercel.com', icon: siVercel, bg: LIGHT, fg: '#000' },
]

type Spot = { x: number; y: number; r: number }

// Positions along the wave, worked out from the real size of the section and where the phone sits in it.
function layout(arc: HTMLElement, phone: HTMLElement): Spot[] {
  const box = arc.getBoundingClientRect()
  const p = phone.getBoundingClientRect()
  const width = box.width
  const size = Math.min(74, Math.max(58, window.innerWidth * 0.049))
  const low = box.height - size * 0.9 // left edge, near the bottom
  const high = p.top - box.top + size * 0.9 // right edge, level with the top of the phone
  const middle = p.left - box.left + p.width / 2 // steepest point, behind the phone
  const spread = Math.max(180, width * 0.13)
  const y = (x: number) => low - (low - high) / (1 + Math.exp(-(x - middle) / spread))

  const spots: Spot[] = []
  const step = size * 1.08
  let travelled = step / 2
  let prevX = -size
  let prevY = y(prevX)
  for (let x = -size + 1; x < width + size && spots.length < 60; x += 1) {
    const yNow = y(x)
    travelled += Math.hypot(x - prevX, yNow - prevY)
    if (travelled >= step) {
      const slope = (y(x + 1) - y(x - 1)) / 2
      spots.push({ x, y: yNow, r: (Math.atan(slope) * 180) / Math.PI })
      travelled = 0
    }
    prevX = x
    prevY = yNow
  }
  return spots
}

export default function StackArc() {
  const ref = useRef<HTMLDivElement>(null)
  const [spots, setSpots] = useState<Spot[]>([])

  useLayoutEffect(() => {
    const arc = ref.current
    const phone = arc?.parentElement?.querySelector<HTMLElement>('.phone')
    if (!arc || !phone) return
    const wide = window.matchMedia('(min-width: 1201px)')
    const update = () => setSpots(wide.matches ? layout(arc, phone) : [])
    update()
    const observer = new ResizeObserver(update)
    observer.observe(arc)
    return () => observer.disconnect()
  }, [])

  // On narrow screens (no spots) the tiles wrap as a plain grid, once each.
  const count = spots.length || TILES.length
  return (
    <div className={spots.length ? 'arc' : 'arc arc-grid'} ref={ref}>
      {Array.from({ length: count }, (_, i) => {
        const tile = TILES[i % TILES.length]
        const spot = spots[i]
        const style = {
          '--bg': tile.bg ?? `#${tile.icon.hex}`,
          ...(spot && { '--x': `${Math.round(spot.x)}px`, '--y': `${Math.round(spot.y)}px`, '--r': `${Math.round(spot.r)}deg` }),
        } as CSSProperties
        // A long wave repeats some tools; the repeats are skipped by keyboard and screen readers.
        const repeat = i >= TILES.length
        return (
          <a
            className="tile"
            style={style}
            key={i}
            href={tile.url}
            target="_blank"
            rel="noopener noreferrer"
            title={tile.name}
            aria-label={`${tile.name} (opens in a new tab)`}
            {...(repeat && { 'aria-hidden': true, tabIndex: -1 })}
          >
            <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
              <path d={tile.icon.path} fill={tile.fg ?? '#fff'} />
            </svg>
          </a>
        )
      })}
    </div>
  )
}
