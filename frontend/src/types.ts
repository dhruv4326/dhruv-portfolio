export type Line = { id: string; role: 'me' | 'bot'; text: string; via: 'chat' | 'call' }
export type Lang = 'en' | 'hi'
export type Timings = { stt?: number; llm?: number; tts?: number; turn?: number }
export type UiEvent = { type: 'show_project'; id: string } | ({ type: 'timings' } & Timings)
