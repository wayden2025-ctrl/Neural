import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { digitMlp, SAMPLES } from '../engine/models'
import { centered, pool2, type MlpTrace } from '../engine/digits'
import { useReduced } from './hooks'

const ORDER = [7, 3, 0, 4, 2, 9, 6, 5, 8, 1]
const best = (t: MlpTrace) => t.probs.indexOf(Math.max(...t.probs))
/** The digit on show and the network's real reading of it. Shared by the 3D and the flat opening. */
export function useDigits(onInput: ((v: Float32Array) => void) | undefined, seen: boolean, /** Keep one digit until the visitor asks for another. */ hold = false) {
  const reduced = useReduced(), pool = useMemo(() => ORDER.map((d) => pool2(SAMPLES[d].find((s) => best(digitMlp.run(s)) === d) ?? SAMPLES[d][0], 28, 'avg')), [])
  const [k, setK] = useState(0), [input, setInput] = useState(pool[0]), [auto, setAuto] = useState(!reduced && !hold), t0 = useRef(performance.now()), own = useRef(false), last = useRef<[number, number] | null>(null), settle = useRef(0)
  const tr = useMemo(() => digitMlp.run14(input), [input]), empty = !input.some((v) => v > 0), ans = best(tr)
  useEffect(() => onInput?.(input), [input, onInput])
  const show = useCallback((n: number) => { own.current = false; t0.current = performance.now(); setK(n); setInput(pool[n % pool.length]) }, [pool])
  useEffect(() => { if (reduced) setAuto(false) }, [reduced])
  useEffect(() => { if (!auto || !seen || hold) return; const t = setInterval(() => { if (!document.hidden) show(k + 1) }, 5200); return () => clearInterval(t) }, [auto, k, show, seen, hold])
  useEffect(() => () => clearTimeout(settle.current), [])
  /** Ink at grid position (x, y), joined to the previous point of the same stroke. */
  const ink = (x: number, y: number, fresh: boolean) => {
    if (fresh) { clearTimeout(settle.current); setAuto(false) }
    const clean = fresh && !own.current, [px, py] = fresh || !last.current ? [x, y] : last.current, steps = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) * 4))
    last.current = [x, y]; own.current = true
    setInput((old) => { const n = clean ? new Float32Array(196) : old.slice(); for (let s = 0; s <= steps; s++) { const cx = px + ((x - px) * s) / steps, cy = py + ((y - py) * s) / steps; for (let i = 0; i < 196; i++) n[i] = Math.max(n[i], Math.min(1, 1.45 - Math.hypot((i % 14) + 0.5 - cx, Math.floor(i / 14) + 0.5 - cy))) } return n })
  }
  // The network learned from centered digits, so a finished drawing slides to the middle of the grid.
  const lift = () => { settle.current = window.setTimeout(() => own.current && setInput((v) => centered(v)), 700) }
  return { input, tr, empty, ans, sure: Math.round(tr.probs[ans] * 100), auto, own, t0, ink, lift, clear: () => { setAuto(false); own.current = true; setInput(new Float32Array(196)) }, step: () => { setAuto(false); show(k + 1) }, toggle: () => { setAuto(!auto); if (!auto) show(k + 1) } }
}
export type Digits = ReturnType<typeof useDigits>
