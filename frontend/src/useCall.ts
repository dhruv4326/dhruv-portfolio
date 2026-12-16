import { useEffect, useRef, useState } from 'react'
import { Room, RoomEvent, Track } from 'livekit-client'
import { errorText } from './chat'
import type { Lang, Line, UiEvent } from './types'

export type CallState = 'idle' | 'connecting' | 'initializing' | 'listening' | 'thinking' | 'speaking'

const AGENT_WAIT_MS = 20000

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

    current
      .on(RoomEvent.TrackSubscribed, (track) => {
        if (track.kind === Track.Kind.Audio) document.body.appendChild(track.attach())
      })
      .on(RoomEvent.TrackUnsubscribed, (track) => track.detach().forEach((el) => el.remove()))
      .on(RoomEvent.ParticipantAttributesChanged, (changed) => {
        const agentState = changed['lk.agent.state']
        if (agentState) {
          window.clearTimeout(wait.current)
          setState(agentState as CallState)
        }
      })
      .on(RoomEvent.DataReceived, (payload, _participant, _kind, topic) => {
        if (topic === 'ui') onUi(JSON.parse(new TextDecoder().decode(payload)))
      })
      .on(RoomEvent.Disconnected, () => {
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

    try {
      const response = await fetch(`/api/call/token?lang=${lang}`, { method: 'POST' })
      if (!response.ok) throw new Error(await errorText(response))
      const { url, token } = await response.json()
      await current.connect(url, token)
      await current.startAudio()
      await current.localParticipant.setMicrophoneEnabled(true)
      wait.current = window.setTimeout(() => {
        setError('The assistant did not join. Please try again later.')
        void current.disconnect()
      }, AGENT_WAIT_MS)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The call could not start.')
      await current.disconnect()
      room.current = null
      setState('idle')
    }
  }

  async function toggleMute() {
    await room.current?.localParticipant.setMicrophoneEnabled(muted)
    setMuted(!muted)
  }

  const end = () => void room.current?.disconnect()

  return { state, inCall, muted, seconds, error, start, end, toggleMute }
}
