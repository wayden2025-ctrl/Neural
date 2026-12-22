import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { holdScroll } from './glide'
import { LESSONS } from '../content/lessons'
import { LABS } from '../content/labs'
import { CONCEPTS } from '../content/concepts'
import { PAPERS } from '../content/papers'

const INDEX = [
  ...LESSONS.map((l) => ({ t: l.title, d: l.lead, k: 'Lesson', to: `/learn/${l.id}` })), ...LABS.map((l) => ({ t: l.name, d: l.line, k: 'Lab', to: `/labs/${l.id}` })),
  ...CONCEPTS.map((c) => ({ t: c.name, d: c.def, k: 'Concept', to: `/explore?concept=${c.id}` })), ...PAPERS.map((p) => ({ t: p.title, d: `${p.by}, ${p.year}`, k: 'Paper', to: `/research#${p.id}` })),
]
export default function Search({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState(''), [i, setI] = useState(0), go = useNavigate(), input = useRef<HTMLInputElement>(null), list = useRef<HTMLUListElement>(null)
  const res = useMemo(() => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean)
    if (!w.length) return INDEX.slice(0, 9)
    return INDEX.map((r) => { const t = r.t.toLowerCase(), all = `${t} ${r.d.toLowerCase()} ${r.k.toLowerCase()}`; return { r, s: w.every((x) => all.includes(x)) ? w.reduce((s, x) => s + (t.startsWith(x) ? 4 : t.includes(x) ? 2 : 0), 1) : 0 } }).filter((x) => x.s).sort((a, b) => b.s - a.s).slice(0, 12).map((x) => x.r)
  }, [q])
  useEffect(() => { const p = document.activeElement as HTMLElement | null, o = document.body.style.overflow; input.current?.focus(); document.body.style.overflow = 'hidden'; holdScroll(true); return () => { document.body.style.overflow = o; holdScroll(false); p?.focus({ preventScroll: true }) } }, [])
  useEffect(() => { list.current?.children[i]?.scrollIntoView({ block: 'nearest' }) }, [i])
  const pick = (to: string) => { onClose(); go(to) }
  return (
    <div className="ov" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pal" role="dialog" aria-modal="true" aria-label="Search"
        onKeyDown={(e) => { if (e.key === 'Escape') onClose(); else if (e.key === 'Tab') e.preventDefault(); else if (e.key === 'ArrowDown') { e.preventDefault(); setI(Math.min(res.length - 1, i + 1)) } else if (e.key === 'ArrowUp') { e.preventDefault(); setI(Math.max(0, i - 1)) } else if (e.key === 'Enter') { e.preventDefault(); if (res[i]) pick(res[i].to) } }}>
        <input ref={input} value={q} placeholder="Search lessons, labs, concepts, papers" aria-label="Search" role="combobox" aria-expanded aria-controls="res" aria-activedescendant={res[i] ? `res-${i}` : undefined} autoComplete="off" onChange={(e) => { setQ(e.target.value); setI(0) }} />
        {res.length ? <ul id="res" role="listbox" ref={list}>{res.map((r, j) => <li key={r.to} id={`res-${j}`} role="option" aria-selected={j === i} onMouseMove={() => setI(j)} onClick={() => pick(r.to)}><b style={{ fontWeight: 500 }}>{r.t}</b><span>{r.k}</span><p>{r.d}</p></li>)}</ul> : <p className="none">Nothing matches "{q}". Try a broader word, such as gradient or attention.</p>}
      </div>
    </div>
  )
}
