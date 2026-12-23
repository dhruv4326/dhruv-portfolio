import type { ReactNode } from 'react'

/** Bold text. While an answer is still arriving, a ** without its partner is hidden instead of shown. */
function inline(text: string): ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*)/)
    .map((part, i) => (i % 2 ? <strong key={i}>{part.slice(2, -2)}</strong> : part.replace(/\*\*/g, '')))
}

const BULLET = /^\s*[-*•]\s+/
const NUMBER = /^\s*\d+[.)]\s+/

/** Shows the simple Markdown the assistant sometimes writes: bold, headings, bullets and numbered lists. */
export default function RichText({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  const lines = text.split('\n')
  for (let i = 0; i < lines.length; ) {
    const marker = [BULLET, NUMBER].find((pattern) => pattern.test(lines[i]))
    if (marker) {
      const start = i
      const items: string[] = []
      for (; i < lines.length && marker.test(lines[i]); i++) items.push(lines[i].replace(marker, ''))
      const children = items.map((item, n) => <li key={n}>{inline(item)}</li>)
      blocks.push(marker === NUMBER ? <ol key={start} start={parseInt(lines[start], 10)}>{children}</ol> : <ul key={start}>{children}</ul>)
      continue
    }
    const heading = /^#{1,6}\s+/.test(lines[i])
    const line = lines[i].replace(/^#{1,6}\s+/, '')
    if (line.trim()) blocks.push(<p key={i}>{heading ? <strong>{inline(line)}</strong> : inline(line)}</p>)
    i++
  }
  return <>{blocks}</>
}
