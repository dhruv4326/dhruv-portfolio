import type { CSSProperties } from 'react'
import {
  siCplusplus, siDocker, siFastapi, siFlask, siGit, siGooglegemini, siLangchain, siLanggraph, siMilvus,
  siModelcontextprotocol, siPostgresql, siPython, siQdrant, siStreamlit, siTemporal,
} from 'simple-icons'

// Decorative arc of tilted tiles for the tools in the skills list. The full list is also written out as text below it.
type Tile = { name: string; icon?: { path: string; hex: string }; text?: string }

const TILES: Tile[] = [
  { name: 'Python', icon: siPython },
  { name: 'C++', icon: siCplusplus },
  { name: 'Flask', icon: siFlask },
  { name: 'LangChain', icon: siLangchain },
  { name: 'LangGraph', icon: siLanggraph },
  { name: 'Gemini', icon: siGooglegemini },
  { name: 'MCP', icon: siModelcontextprotocol },
  { name: 'Qdrant', icon: siQdrant },
  { name: 'Milvus', icon: siMilvus },
  { name: 'Streamlit', icon: siStreamlit },
  { name: 'FastAPI', icon: siFastapi },
  { name: 'PostgreSQL', icon: siPostgresql },
  { name: 'Temporal', icon: siTemporal },
  { name: 'Docker', icon: siDocker },
  { name: 'Git', icon: siGit },
]

export default function StackArc() {
  return (
    <div className="arc" aria-hidden="true">
      {TILES.map((tile, i) => {
        const t = i / (TILES.length - 1)
        const style = {
          '--x': `${2 + t * 96}%`,
          '--y': `${Math.round(250 - 215 * Math.pow(t, 1.5))}px`,
          '--r': `${Math.round(-8 - 42 * t + (i % 2 ? 5 : -5))}deg`,
        } as CSSProperties
        return (
          <span className="tile" style={style} key={tile.name}>
            {tile.icon ? (
              <svg viewBox="0 0 24 24" focusable="false">
                <path d={tile.icon.path} fill={`#${tile.icon.hex}`} />
              </svg>
            ) : (
              <b>{tile.text}</b>
            )}
          </span>
        )
      })}
    </div>
  )
}
