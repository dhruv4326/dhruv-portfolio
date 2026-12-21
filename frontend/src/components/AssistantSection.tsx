import { FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { ask, errorText } from '../chat'
import type { Lang, Line, Timings, UiEvent } from '../types'
import { useCall } from '../useCall'
import './assistant.css'

// Loaded only when VITE_ENABLE_ASSISTANT === "true" (see App.tsx). It is the only place that talks to /api.

const SUGGESTIONS = {
  en: ['What has Dhruv built at work?', 'Tell me about the RAG projects.', 'What are the main skills?'],
  hi: ['ध्रुव ने काम पर क्या बनाया है?', 'RAG projects के बारे में बताइए।', 'मुख्य skills क्या हैं?'],
}
const STATUS = {
  idle: 'Call my AI assistant',
  connecting: 'Connecting',
  initializing: 'Connecting',
  listening: 'Listening',
  thinking: 'Thinking',
  speaking: 'Speaking',
}

/** Highlights the project card (an element with this id on the page) and scrolls to it. */
function showProject(id: string) {
  document.querySelectorAll('.shown').forEach((el) => el.classList.remove('shown'))
  const card = document.getElementById(id)
  card?.classList.add('shown')
  card?.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    block: 'center',
  })
}

export default function AssistantSection() {
  const [lines, setLines] = useState<Line[]>([
    { id: 'hello', role: 'bot', text: "Hi, I'm Dhruv's AI assistant. Call me or type a question.", via: 'chat' },
  ])
  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)
  const [lang, setLang] = useState<Lang>('en')
  const [timings, setTimings] = useState<Timings>({})
  const [note, setNote] = useState('')
  const log = useRef<HTMLDivElement>(null)

  const upsert = useCallback((line: Line) => {
    setLines((all) =>
      all.some((l) => l.id === line.id) ? all.map((l) => (l.id === line.id ? line : l)) : [...all, line],
    )
  }, [])
  const onUi = useCallback((event: UiEvent) => {
    if (event.type === 'show_project') {
      showProject(event.id)
    } else {
      const { type: _type, ...measured } = event
      setTimings((all) => ({ ...all, ...measured }))
    }
  }, [])
  const call = useCall(upsert, onUi)

  useEffect(() => {
    log.current?.scrollTo(0, log.current.scrollHeight)
  }, [lines])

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

  const clock = `${Math.floor(call.seconds / 60)}:${String(call.seconds % 60).padStart(2, '0')}`

  return (
    <section className="assistant" id="assistant" aria-labelledby="assistant-title">
      <div className="assistant-head">
        <h2 id="assistant-title">Talk to my AI assistant</h2>
        <div className="row">
          {(['en', 'hi'] as const).map((code) => (
            <button key={code} aria-pressed={lang === code} disabled={call.inCall} onClick={() => setLang(code)}>
              {code === 'en' ? 'English' : 'हिंदी'}
            </button>
          ))}
        </div>
      </div>

      <div className="columns">
        <div className="call">
          <button className="orb" onClick={() => call.start(lang)} disabled={call.inCall}>
            {call.inCall ? clock : 'Call'}
          </button>
          <p aria-live="polite">{STATUS[call.state]}</p>
          {call.inCall && (
            <div className="row">
              <button onClick={call.toggleMute} aria-pressed={call.muted}>{call.muted ? 'Unmute' : 'Mute'}</button>
              <button className="primary" onClick={call.end}>End call</button>
            </div>
          )}
          {call.error && <p className="error" role="alert">{call.error}</p>}
          <p className="note">You are talking to an AI. Your audio is sent to speech services.</p>
          {SUGGESTIONS[lang].map((s) => (
            <button key={s} className="chip" onClick={() => send(s)} disabled={busy}>{s}</button>
          ))}
        </div>

        <div className="chat">
          <div className="log" ref={log} aria-live="polite">
            {lines.map((line) => (
              <div key={line.id} className={`message ${line.role}`}>{line.text}</div>
            ))}
          </div>
          <form onSubmit={(e: FormEvent) => { e.preventDefault(); void send(question) }}>
            <input
              id="question"
              aria-label="Type a question"
              placeholder="Or type your question"
              maxLength={500}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
            <button className="primary" disabled={busy}>Send</button>
          </form>
        </div>
      </div>

      <div className="timings" aria-label="Behind the scenes">
        <h3>Behind the scenes (last reply in a call)</h3>
        <dl>
          {([['turn', 'Waiting for you to finish'], ['stt', 'Speech to text'], ['llm', 'Model, first word'], ['tts', 'First sound']] as const).map(
            ([key, label]) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{timings[key] === undefined ? '–' : `${timings[key]} ms`}</dd>
              </div>
            ),
          )}
        </dl>
      </div>

      <details>
        <summary>Leave a message for Dhruv</summary>
        <form className="stack" onSubmit={leaveMessage}>
          <input id="name" name="name" placeholder="Your name" aria-label="Your name" maxLength={100} required />
          <input id="contact" name="contact" placeholder="Email or phone" aria-label="Email or phone" maxLength={200} required />
          <textarea id="message" name="message" placeholder="Message" aria-label="Message" maxLength={1000} rows={3} required />
          <button className="primary">Send message</button>
          <p role="status">{note}</p>
        </form>
      </details>
    </section>
  )
}
