import type { Line, UiEvent } from './types'

/** Sends the typed conversation and reports the answer as it streams in. */
export async function ask(
  history: Line[],
  onText: (answer: string) => void,
  onUi: (event: UiEvent) => void,
): Promise<void> {
  const messages = history
    .filter((line) => line.via === 'chat' && line.text)
    .slice(-20)
    .map((line) => ({ role: line.role === 'me' ? 'user' : 'assistant', content: line.text.slice(0, 2000) }))
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
  })
  if (!response.ok || !response.body) throw new Error(await errorText(response))

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  let answer = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) return
    buffer += value
    const events = buffer.split('\n\n')
    buffer = events.pop()!
    for (const event of events) {
      const data = event.replace(/^data: /, '')
      if (data === '[DONE]') return
      const payload = JSON.parse(data)
      if (payload.error) throw new Error(payload.error)
      if (payload.ui) {
        onUi(payload.ui)
      } else {
        answer += payload.text
        onText(answer)
      }
    }
  }
}

export async function errorText(response: Response): Promise<string> {
  try {
    const body = await response.json()
    if (typeof body.detail === 'string') return body.detail
  } catch {
    // not JSON
  }
  return 'The server is not reachable. Is the backend running?'
}
