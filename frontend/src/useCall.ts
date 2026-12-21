import { useEffect, useRef, useState } from 'react'
import { Room, RoomEvent, Track, createLocalAudioTrack } from 'livekit-client'
import { errorText } from './chat'
import type { Lang, Line, UiEvent } from './types'

export type CallState = 'idle' | 'connecting' | 'initializing' | 'listening' | 'thinking' | 'speaking'

const AGENT_WAIT_MS = 20000

/** A short, friendly reason the call could not start. */
function startError(e: unknown): string {
  const name = e instanceof Error ? e.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError')
    return 'The microphone is blocked. Allow it from the icon in the address bar, or type instead.'
  if (name === 'NotFoundError') return 'No microphone was found. You can type instead.'
  return e instanceof Error ? e.message : 'The call could not start.'
}

export function useCall(onCaption: (line: Line) => void, onUi: (event: UiEvent) => void) {
  const [state, setState] = useState<CallState>('idle')
  const [muted, setMuted] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState('')
  const room = useRef<Room | null>(null)
  const wait = useRef<number>(undefined)

  const inCall = state !== 'idle'

  useEffect(() => {
    if (!inCall) return
    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(timer)
  }, [inCall])

  useEffect(() => () => void room.current?.disconnect(), [])

  async function start(lang: Lang) {
    if (room.current) return
    setError('')
    setSeconds(0)
    setMuted(false)
    setState('connecting')
    const current = new Room()
    room.current = current
    // Events from a room that was replaced (a cancelled or restarted call) must not touch the new call.
    const mine = () => room.current === current

    current
      .on(RoomEvent.TrackSubscribed, (track) => {
        if (track.kind === Track.Kind.Audio) document.body.appendChild(track.attach())
      })
      .on(RoomEvent.TrackUnsubscribed, (track) => track.detach().forEach((el) => el.remove()))
      .on(RoomEvent.ParticipantAttributesChanged, (changed) => {
        const agentState = changed['lk.agent.state']
        if (agentState && mine()) {
          window.clearTimeout(wait.current)
          setState(agentState as CallState)
        }
      })
      .on(RoomEvent.DataReceived, (payload, _participant, _kind, topic) => {
        if (topic === 'ui' && mine()) onUi(JSON.parse(new TextDecoder().decode(payload)))
      })
      .on(RoomEvent.Disconnected, () => {
        if (!mine()) return
        window.clearTimeout(wait.current)
        room.current = null
        setState('idle')
      })

    // Captions for both sides. A later stream with the same segment id replaces the earlier text.
    current.registerTextStreamHandler('lk.transcription', async (reader, participant) => {
      const id = reader.info.attributes?.['lk.segment_id'] ?? reader.info.id
      const role = participant.identity === current.localParticipant.identity ? 'me' : 'bot'
      let text = ''
      for await (const chunk of reader) {
        text += chunk
        onCaption({ id, role, text, via: 'call' })
      }
    })

    let mic: Awaited<ReturnType<typeof createLocalAudioTrack>> | undefined
    try {
      // The microphone first: if it is blocked, no call is used up and no agent is started.
      // The browser cleans the audio before it reaches the agent. voiceIsolation (where supported)
      // also removes other people talking nearby, which noiseSuppression alone does not.
      mic = await createLocalAudioTrack({
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        voiceIsolation: true,
      })
      if (!mine()) throw new Error('cancelled')
      const response = await fetch(`/api/call/token?lang=${lang}`, { method: 'POST' })
      if (!response.ok) throw new Error(await errorText(response))
      const { url, token } = await response.json()
      await current.connect(url, token)
      await current.startAudio()
      await current.localParticipant.publishTrack(mic)
      if (!mine()) return
      wait.current = window.setTimeout(() => {
        setError('The assistant did not join. Please try again later.')
        void current.disconnect()
      }, AGENT_WAIT_MS)
    } catch (e) {
      mic?.stop()
      if (!mine()) {
        void current.disconnect() // cancelled while connecting: not an error
        return
      }
      room.current = null
      setError(startError(e))
      setState('idle')
      await current.disconnect()
    }
  }

  async function toggleMute() {
    await room.current?.localParticipant.setMicrophoneEnabled(muted)
    setMuted(!muted)
  }

  /** Ends the call, or cancels one that is still connecting. */
  const end = () => {
    const current = room.current
    if (!current) return
    window.clearTimeout(wait.current)
    room.current = null
    setState('idle')
    void current.disconnect()
  }

  return { state, inCall, muted, seconds, error, start, end, toggleMute }
}
