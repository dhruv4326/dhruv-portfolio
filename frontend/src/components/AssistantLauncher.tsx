import { Suspense, lazy, useEffect, useState, type ReactNode } from 'react'
import Glass from './Glass'

// The corner button. It is small and loads with the page. The assistant itself (Assistant.tsx, with
// livekit-client) loads on first use, or a few seconds after the page settles so a call starts quickly.
const loadAssistant = () => import('./Assistant')
const Assistant = lazy(loadAssistant)
const PREFETCH_MS = 3000

export type Request = { kind: 'call' | 'chat'; n: number }

/** Starts a call: the page blurs while it connects. Used by the corner button, the hero button and the pill. */
export function startAssistantCall() {
  window.dispatchEvent(new Event('assistant:call'))
}

const ORB_BARS = [10, 16, 24, 32, 40, 46, 40, 32, 24, 16, 10]

/** The sound-wave circle used by the call screen and the call bar. */
export function CallOrb({ small = false, live = false, still = false }: { small?: boolean; live?: boolean; still?: boolean }) {
  const bars = small ? ORB_BARS.filter((_, i) => i % 2 === 0) : ORB_BARS
  return (
    <div className={`call-orb${small ? ' small' : ''}${live ? ' live' : ''}${still ? ' still' : ''}`} aria-hidden="true">
      {bars.map((h, i) => (
        <i key={i} style={{ height: small ? h * 0.55 : h * 1.6, animationDelay: `${(i % 5) * -0.2}s` }} />
      ))}
    </div>
  )
}

/** The glass card of the call screen, with soft colours drifting behind it. */
export function CallCard({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="call-glow" aria-hidden="true"><i /><i /><i /></div>
      <Glass className="call-card" radius={44}>{children}</Glass>
    </>
  )
}

/** Shown for the moment it takes to load the assistant after a call was asked for. */
function LoadingOverlay() {
  return (
    <div className="call-overlay" role="status">
      <CallCard>
        <CallOrb />
        <h2>Connecting to Dhruv's AI…</h2>
        <p>Allow the microphone when your browser asks.</p>
      </CallCard>
    </div>
  )
}

export default function AssistantLauncher() {
  const [request, setRequest] = useState<Request | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => void loadAssistant(), PREFETCH_MS)
    const ask = (kind: Request['kind']) => () => setRequest((r) => ({ kind, n: (r?.n ?? 0) + 1 }))
    const onCall = ask('call')
    const onChat = ask('chat')
    window.addEventListener('assistant:call', onCall)
    window.addEventListener('assistant:chat', onChat)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('assistant:call', onCall)
      window.removeEventListener('assistant:chat', onChat)
    }
  }, [])

  return (
    <>
      {request && (
        <Suspense fallback={request.kind === 'call' ? <LoadingOverlay /> : null}>
          <Assistant request={request} onBusy={setBusy} />
        </Suspense>
      )}
      {!busy && (
        <button className="launcher" onClick={startAssistantCall} aria-label="Call my AI assistant">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            {[4, 8, 12, 16, 20].map((x, i) => (
              <rect key={x} x={x - 1} y={12 - [3, 6, 9, 6, 3][i]} width="2" height={[6, 12, 18, 12, 6][i]} rx="1" />
            ))}
          </svg>
          <span>Ask my AI</span>
        </button>
      )}
    </>
  )
}
