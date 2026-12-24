import { FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { ask, errorText } from '../chat'
import type { Lang, Line, Timings, UiEvent } from '../types'
import { useCall } from '../useCall'
import { CallCard, CallOrb, type Request } from './AssistantLauncher'
import Glass from './Glass'
import './assistant.css'
import RichText from './RichText'

// The AI assistant, loaded on first use (or when the page is idle) so livekit-client is not in the first load.
// A call goes through three stages:
//   1. Connecting: the page blurs behind a full-screen overlay.
//   2. Connected: the overlay shows the agent's greeting.
//   3. In the call: once the greeting ends, the overlay gives way to a floating call bar, so the visitor can
//      read the page and see the project cards the agent highlights.
// "Show chat" / "Prefer typing?" open a full-height side panel with the transcript and the text box.

const SUGGESTIONS = {
  en: ['What has Dhruv built at work?', 'Tell me about the RAG projects.', 'What are the main skills?'],
  hi: ['ध्रुव ने काम पर क्या बनाया है?', 'RAG projects के बारे में बताइए।', 'मुख्य skills क्या हैं?'],
}
const TIMING_LABELS = [
  ['turn', 'Waiting for you to finish'],
  ['stt', 'Speech to text'],
  ['llm', 'Model, first word'],
  ['tts', 'First sound'],
] as const
const CONNECTED = new Set(['listening', 'thinking', 'speaking'])
const GREETING_FALLBACK_MS = 12000 // move to the call bar even if the greeting never finishes
const LANG_KEY = 'assistant-lang'

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Highlights the project card (an element with this id on the page) and scrolls to it. */
function showProject(id: string) {
  document.querySelectorAll('.shown').forEach((el) => el.classList.remove('shown'))
  const card = document.getElementById(id)
  card?.classList.add('shown')
  card?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' })
}

/** Speech recognition can split what the visitor says into pieces. Show them as one message. */
function joinSpoken(lines: Line[]): Line[] {
  const joined: Line[] = []
  for (const line of lines) {
    const last = joined.at(-1)
    if (last?.role === 'me' && last.via === 'call' && line.role === 'me' && line.via === 'call')
      joined[joined.length - 1] = { ...last, text: `${last.text} ${line.text}` }
    else joined.push(line)
  }
  return joined
}

function focusLauncher() {
  window.setTimeout(() => document.querySelector<HTMLElement>('.launcher')?.focus(), 0)
}

type Props = {
  request: Request
  /** True while the overlay, the call or the panel is showing, so the corner button can hide. */
  onBusy: (busy: boolean) => void
}

export default function Assistant({ request, onBusy }: Props) {
  const [lines, setLines] = useState<Line[]>([
    { id: 'hello', role: 'bot', text: "Hi, I'm Dhruv's AI assistant. Call me or type a question.", via: 'chat' },
  ])
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem(LANG_KEY) === 'hi' ? 'hi' : 'en'))
  const [overlay, setOverlay] = useState(false)
  const [panelOpen, setPanelOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)
  const [timings, setTimings] = useState<Timings>({})
  const [note, setNote] = useState('')
  const handled = useRef(0)
  const lastState = useRef('idle')

  const upsert = useCallback((line: Line) => {
    setLines((all) =>
      all.some((l) => l.id === line.id) ? all.map((l) => (l.id === line.id ? line : l)) : [...all, line],
    )
  }, [])
  const onUi = useCallback((event: UiEvent) => {
    if (event.type === 'show_project') {
      setOverlay(false) // the visitor must see the card
      showProject(event.id)
    } else {
      const { type: _type, ...measured } = event
      setTimings((all) => ({ ...all, ...measured }))
    }
  }, [])
  const call = useCall(upsert, onUi)
  const connected = CONNECTED.has(call.state)
  const clock = `${Math.floor(call.seconds / 60)}:${String(call.seconds % 60).padStart(2, '0')}`
  const shownLines = joinSpoken(lines)
  const lastCallLine = [...shownLines].reverse().find((l) => l.via === 'call')

  function startCall(code: Lang = lang) {
    setOverlay(true)
    if (!call.inCall) void call.start(code)
  }

  function openPanel() {
    setPanelOpen(true)
  }

  function closePanel() {
    setPanelOpen(false)
    if (!call.inCall) focusLauncher()
  }

  function chooseLang(code: Lang) {
    if (code === lang) return
    setLang(code)
    localStorage.setItem(LANG_KEY, code)
    if (call.inCall && !connected) {
      call.end() // still connecting: restart in the new language
      void call.start(code)
    }
  }

  function cancelCall() {
    call.end()
    setOverlay(false)
    focusLauncher()
  }

  function typeInstead() {
    call.end()
    setOverlay(false)
    openPanel()
  }

  // A request from the corner button, the hero button, the sound-wave pill or "Show chat".
  useEffect(() => {
    if (request.n <= handled.current) return
    handled.current = request.n
    if (request.kind === 'call') startCall()
    else openPanel()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request])

  // Stage 2 to 3: when the greeting ends (the agent goes from speaking to listening), or after a while.
  useEffect(() => {
    const previous = lastState.current
    lastState.current = call.state
    if (overlay && previous === 'speaking' && call.state === 'listening') setOverlay(false)
    if (!call.inCall && !call.error && previous !== 'idle') setOverlay(false) // the call ended
  }, [call.state, call.inCall, call.error, overlay])

  useEffect(() => {
    if (!overlay || !connected) return
    const timer = window.setTimeout(() => setOverlay(false), GREETING_FALLBACK_MS)
    return () => window.clearTimeout(timer)
  }, [overlay, connected])

  useEffect(() => onBusy(overlay || call.inCall || panelOpen), [overlay, call.inCall, panelOpen, onBusy])

  // On wide screens the page makes room for the panel, so highlighted cards stay visible (styles.css).
  useEffect(() => {
    document.body.classList.toggle('assistant-open', panelOpen)
  }, [panelOpen])

  // Esc: cancels a call that is connecting, shrinks a connected call to the bar, or closes the panel.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (overlay) {
        if (connected) setOverlay(false)
        else cancelCall()
      } else if (panelOpen) {
        closePanel()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  async function send(text: string) {
    if (!text.trim() || busy) return
    setBusy(true)
    setQuestion('')
    const mine: Line = { id: crypto.randomUUID(), role: 'me', text: text.trim(), via: 'chat' }
    const replyId = crypto.randomUUID()
    upsert(mine)
    try {
      await ask([...lines, mine], (answer) => upsert({ id: replyId, role: 'bot', text: answer, via: 'chat' }), onUi)
    } catch (e) {
      // marked as 'call' so an error message is never sent back to the model as history
      upsert({ id: replyId, role: 'bot', text: e instanceof Error ? e.message : 'Something went wrong.', via: 'call' })
    } finally {
      setBusy(false)
    }
  }

  async function leaveMessage(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const response = await fetch('/api/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    }).catch(() => null)
    if (response?.ok) {
      form.reset()
      setNote('Message sent.')
    } else {
      setNote(response ? await errorText(response) : 'The server is not reachable.')
    }
  }

  return (
    <>
      {overlay && (
        <CallOverlay
          lang={lang}
          connected={connected}
          error={call.inCall ? '' : call.error}
          caption={lastCallLine?.role === 'bot' ? lastCallLine.text : ''}
          muted={call.muted}
          onLang={chooseLang}
          onCancel={cancelCall}
          onRetry={() => startCall()}
          onType={typeInstead}
          onBrowse={() => setOverlay(false)}
          onMute={call.toggleMute}
          onEnd={cancelCall}
        />
      )}

      {call.inCall && !overlay && !panelOpen && (
        <div className="callbar-dock" role="region" aria-label="Call with Dhruv's AI"><Glass className="callbar-float" radius={38} rim={20} blur={7}>
          <CallOrb small live={call.state === 'speaking'} />
          <div className="cb-text">
            <p className="cb-who">Dhruv's AI · {connected ? call.state : 'connecting'}</p>
            <p className="cb-caption" aria-live="polite">
              {lastCallLine ? (lastCallLine.role === 'me' ? `You: ${lastCallLine.text}` : `“${lastCallLine.text}”`) : 'Say hi'}
            </p>
          </div>
          <span className="cb-time">{clock}</span>
          <button onClick={openPanel}>Show chat</button>
          <button onClick={call.toggleMute} aria-pressed={call.muted}>{call.muted ? 'Unmute' : 'Mute'}</button>
          <button className="end" onClick={cancelCall}>End</button>
        </Glass></div>
      )}

      <section id="assistant-panel" className="assistant" role="dialog" aria-labelledby="assistant-title" hidden={!panelOpen}>
        <header className="assistant-head">
          <h2 id="assistant-title">Ask my AI assistant</h2>
          <div className="row">
            {(['en', 'hi'] as const).map((code) => (
              <button key={code} className="small" aria-pressed={lang === code} disabled={call.inCall} onClick={() => chooseLang(code)}>
                {code === 'en' ? 'EN' : 'हिं'}
              </button>
            ))}
            <button className="close" onClick={closePanel} aria-label="Close the assistant">×</button>
          </div>
        </header>

        <div className="callbar">
          <button className={`orb${call.inCall ? ' live' : ''}`} onClick={() => startCall()} disabled={call.inCall}
            aria-label={call.inCall ? `In call, ${clock}` : 'Start a voice call'}>
            {call.inCall ? clock : 'Call'}
          </button>
          <div className="callinfo">
            <p className="state" aria-live="polite">{call.inCall ? (connected ? `In call · ${call.state}` : 'Connecting…') : 'Talk to me, or type below'}</p>
            {call.inCall ? (
              <div className="row">
                <button className="small" onClick={call.toggleMute} aria-pressed={call.muted}>{call.muted ? 'Unmute' : 'Mute'}</button>
                <button className="small primary" onClick={cancelCall}>End call</button>
              </div>
            ) : (
              <p className="note">English or Hindi. You are talking to an AI; your audio goes to speech services.</p>
            )}
          </div>
        </div>
        {!call.inCall && call.error && <p className="error" role="alert">{call.error}</p>}

        <Log lines={shownLines} open={panelOpen}>
          {lines.length === 1 && (
            <div className="chips">
              {SUGGESTIONS[lang].map((s) => (
                <button key={s} className="chip" onClick={() => send(s)} disabled={busy}>{s}</button>
              ))}
            </div>
          )}
        </Log>

        <form className="ask" onSubmit={(e: FormEvent) => { e.preventDefault(); void send(question) }}>
          <input id="question" aria-label="Type a question" placeholder="Type a question" maxLength={500}
            value={question} onChange={(e) => setQuestion(e.target.value)} />
          <button className="primary" disabled={busy}>Send</button>
        </form>

        <div className="extras">
          <details>
            <summary>Leave a message</summary>
            <form className="stack" onSubmit={leaveMessage}>
              <input id="name" name="name" placeholder="Your name" aria-label="Your name" maxLength={100} required />
              <input id="contact" name="contact" placeholder="Email or phone" aria-label="Email or phone" maxLength={200} required />
              <textarea id="message" name="message" placeholder="Message" aria-label="Message" maxLength={1000} rows={3} required />
              <button className="primary">Send message</button>
              <p role="status">{note}</p>
            </form>
          </details>
          <details>
            <summary>Behind the scenes</summary>
            <p className="note">Delays for the last reply in a call.</p>
            <dl>
              {TIMING_LABELS.map(([key, label]) => (
                <div key={key}>
                  <dt>{label}</dt>
                  <dd>{timings[key] === undefined ? '–' : `${timings[key]} ms`}</dd>
                </div>
              ))}
            </dl>
          </details>
        </div>
      </section>
    </>
  )
}

function Log({ lines, open, children }: { lines: Line[]; open: boolean; children: React.ReactNode }) {
  const log = useRef<HTMLDivElement>(null)
  useEffect(() => {
    log.current?.scrollTo(0, log.current.scrollHeight)
  }, [lines, open])
  return (
    <div className="log" ref={log} aria-live="polite">
      {lines.map((line) => (
        <div key={line.id} className={`message ${line.role}`}>{line.role === 'bot' ? <RichText text={line.text} /> : line.text}</div>
      ))}
      {children}
    </div>
  )
}

type OverlayProps = {
  lang: Lang
  connected: boolean
  error: string
  caption: string
  muted: boolean
  onLang: (code: Lang) => void
  onCancel: () => void
  onRetry: () => void
  onType: () => void
  onBrowse: () => void
  onMute: () => void
  onEnd: () => void
}

/** Stages 1 and 2: the full-screen, blurred call screen. */
function CallOverlay(p: OverlayProps) {
  const first = useRef<HTMLButtonElement>(null)
  const stage = p.error ? 'error' : p.connected ? 'connected' : 'connecting'
  useEffect(() => first.current?.focus(), [stage])

  return (
    <div className="call-overlay" role="dialog" aria-modal="true" aria-labelledby="call-title">
      <CallCard>
        <div className="call-lang">
          {(['en', 'hi'] as const).map((code) => (
            <button key={code} aria-pressed={p.lang === code} disabled={p.connected} onClick={() => p.onLang(code)}>
              {code === 'en' ? 'English' : 'हिंदी'}
            </button>
          ))}
        </div>
        <CallOrb live={stage === 'connected'} still={stage === 'error'} />
        {stage === 'connecting' && (
          <>
            <h2 id="call-title">Connecting to Dhruv's AI…</h2>
            <p>Allow the microphone when your browser asks.</p>
            <div className="call-actions">
              <button ref={first} onClick={p.onCancel}>Cancel</button>
              <button className="link" onClick={p.onType}>Prefer typing? Open text chat</button>
            </div>
          </>
        )}
        {stage === 'connected' && (
          <>
            <h2 id="call-title">Connected. Say hi <span aria-hidden="true">👋</span></h2>
            <p aria-live="polite"><span className="dot" aria-hidden="true" />{p.caption ? `Dhruv's AI: “${p.caption}”` : 'Listening…'}</p>
            <div className="call-actions">
              <button onClick={p.onMute} aria-pressed={p.muted}>{p.muted ? 'Unmute' : 'Mute'}</button>
              <button className="end" onClick={p.onEnd}>End call</button>
              <button ref={first} className="link" onClick={p.onBrowse}>Keep talking while I browse</button>
            </div>
          </>
        )}
        {stage === 'error' && (
          <>
            <h2 id="call-title">The call couldn't start</h2>
            <p role="alert">{p.error}</p>
            <div className="call-actions">
              <button ref={first} className="end" onClick={p.onRetry}>Try again</button>
              <button onClick={p.onType}>Type instead</button>
              <button className="link" onClick={p.onCancel}>Close</button>
            </div>
          </>
        )}
      </CallCard>
    </div>
  )
}
