import { useState } from 'react'

const RE = /(#.*$)|("[^"]*"|'[^']*')|\b(import|from|as|def|return|for|in|if|else|while|class|and|not|with|lambda|True|False|None)\b|\b(\d+\.?\d*(?:e-?\d+)?)\b/gm
export function Code({ children }: { children: string }) {
  const [copied, set] = useState(false), src = children.trim()
  const parts: React.ReactNode[] = []
  let at = 0
  for (const m of src.matchAll(RE)) {
    parts.push(src.slice(at, m.index), <span key={m.index} className={m[1] ? 'c-c' : m[2] ? 'c-s' : m[3] ? 'c-k' : 'c-n'}>{m[0]}</span>)
    at = m.index + m[0].length
  }
  parts.push(src.slice(at))
  return (
    <div className="code"><pre tabIndex={0}><code>{parts}</code></pre>
      <button type="button" className="btn" onClick={() => navigator.clipboard?.writeText(src).then(() => { set(true); setTimeout(() => set(false), 1600) }, () => {})}>{copied ? 'Copied' : 'Copy'}</button>
    </div>
  )
}
