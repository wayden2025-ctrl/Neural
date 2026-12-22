import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AFTER, lesson, LESSONS } from '../content/lessons'
import { getDone } from './hooks'
import { Sketch } from './Sketch'

const LINE: Record<string, string> = { 'neural-networks': 'Functions with adjustable numbers', 'gradient-descent': 'Improving by going downhill', backpropagation: 'Finding every slope at once', 'computer-vision': 'Small filters, used everywhere', transformers: 'Words that look at words', 'reinforcement-learning': 'Learning from reward alone' }
export const nextLesson = () => { const d = getDone(); return LESSONS.find((l) => !d.includes(l.id)) }

/** A halftone edge: dots grow from nothing on the left and bottom until they join into the full picture. Anchored bottom left, so it fits any card. */
const DOTS = (() => {
  const w = 560, h = 260, p = 5, row = p * 0.866, left = 84, foot = 40, by = new Map<string, string>()
  for (let j = 0; j * row < h; j++) for (let i = 0; i * p < w; i++) {
    const x = i * p + (j % 2 ? p / 2 : 0) + 2, up = j * row + 2, t = Math.min(1, x / left) * Math.min(1, (up + 4) / foot); if (x > left + 18 && up > foot + 24) continue
    if (t < 0.04) continue; const d = t.toFixed(2); by.set(d, (by.get(d) ?? '') + `M${x.toFixed(1)} ${(h - up).toFixed(1)}h0`)
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter><path filter="url(#b)" d="M${left - 14} -60H${w + 60}V${h - foot + 8}H${left - 14}z"/><g stroke="#000" stroke-linecap="round">${[...by].map(([t, m]) => `<path stroke-width="${(p * (0.2 + 1.04 * +t)).toFixed(2)}" stroke-opacity="${Math.min(1, 0.25 + 1.1 * +t).toFixed(2)}" d="${m}"/>`).join('')}</g></svg>`
  return { '--dots': `url("data:image/svg+xml,${encodeURIComponent(svg)}")` } as React.CSSProperties
})()

interface Wire { id: string; d: string; x: number; y: number; down: boolean }
/** Straight lines between the cards, measured from the page so they always meet an edge. */
function useWires(box: React.RefObject<HTMLDivElement | null>) {
  const [w, set] = useState<{ w: number; h: number; wires: Wire[] }>({ w: 0, h: 0, wires: [] })
  useLayoutEffect(() => {
    const el = box.current!, at = (id: string) => { const n = el.querySelector<HTMLElement>(`[data-node="${id}"]`)!, p = n.offsetParent as HTMLElement, o = p === el ? { x: 0, y: 0 } : { x: p.offsetLeft, y: p.offsetTop }; return { x: n.offsetLeft + o.x, y: n.offsetTop + o.y, w: n.offsetWidth, h: n.offsetHeight } }
    const go = () => {
      if (getComputedStyle(el).getPropertyValue('--wires').trim() !== '1') { set({ w: 0, h: 0, wires: [] }); return }
      const wires = Object.entries(AFTER).map(([id, f]): Wire => {
        const a = at(f!), b = at(id), x1 = a.x + a.w, y1 = a.y + a.h / 2
        if (Math.abs(a.y - b.y) < 4) return { id, x: b.x, y: y1, down: false, d: `M${x1} ${y1}H${b.x}` }
        const gx = x1 + (at('gradient-descent').x - x1) / 2, gy = a.y + a.h + (b.y - a.y - a.h) / 2, x = b.x + b.w / 2
        return { id, x, y: b.y, down: true, d: `M${x1} ${y1}H${gx}V${gy}H${x}V${b.y}` }
      })
      set({ w: el.offsetWidth, h: el.offsetHeight, wires })
    }
    go(); const o = new ResizeObserver(go); o.observe(el); el.querySelectorAll('[data-node]').forEach((n) => o.observe(n)); return () => o.disconnect()
  }, [box])
  return w
}
/** Which lesson builds on which. Each card shows the idea as a drawing, next to a picture of its lab. */
export function LessonMap() {
  const box = useRef<HTMLDivElement>(null), done = getDone(), next = nextLesson(), { w, h, wires } = useWires(box), [on, setOn] = useState('')
  return <div className="map" ref={box} style={DOTS}>
    {w > 0 && <svg className="wires" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>{[...wires].sort((a, b) => +(a.id === on) - +(b.id === on)).map((q) => <g key={q.id} className={q.id === on ? 'on' : ''}><path d={q.d} /><path d={q.down ? `M${q.x - 5} ${q.y - 8}l5 7 5-7` : `M${q.x - 8} ${q.y - 5}l7 5-7 5`} /></g>)}</svg>}
    <ol>{LESSONS.map((l) => { const from = AFTER[l.id], d = done.includes(l.id)
      return <li key={l.id} className={`at-${l.id}`}><Link to={`/learn/${l.id}`} data-node={l.id} className={'node' + (l === next ? ' upnext' : '')} onPointerEnter={() => setOn(l.id)} onPointerLeave={() => setOn('')} onFocus={() => setOn(l.id)} onBlur={() => setOn('')}>
        <span className="pics"><Sketch id={l.id} /><img src={`/labs/${l.labId}.webp`} width={1200} height={800} alt="" loading="lazy" decoding="async" data-model /></span>
        <span className="say"><b>{l.title}</b><span>{LINE[l.id]}</span><small>{d ? 'Completed' : from ? `After ${lesson(from)!.title.toLowerCase()}` : 'Nothing to read first'}</small></span>
      </Link></li>
    })}</ol>
  </div>
}
