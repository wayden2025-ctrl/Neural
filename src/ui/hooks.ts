import { useEffect, useRef, useState, type RefObject } from 'react'

/** Calls fn at most `fps` times a second while running. Pauses when the element is off screen or the tab is hidden. */
export const webgl = (() => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } })()
export function useTicker(fn: () => void, running: boolean, fps = 60, el?: RefObject<Element | null>) {
  const cb = useRef(fn)
  cb.current = fn
  useEffect(() => {
    if (!running) return
    let raf = 0, last = 0, visible = true
    const io = el?.current ? new IntersectionObserver(([e]) => { visible = e.isIntersecting }) : null
    if (io) io.observe(el!.current!)
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop)
      if (visible && t - last >= 1000 / fps - 2) { last = t; cb.current() }
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); io?.disconnect() }
  }, [running, fps, el])
}
export function useMedia(q: string) {
  const [m, set] = useState(() => matchMedia(q).matches)
  useEffect(() => {
    const l = matchMedia(q), f = () => set(l.matches)
    f(); l.addEventListener('change', f)
    return () => l.removeEventListener('change', f)
  }, [q])
  return m
}
export const useReduced = () => useMedia('(prefers-reduced-motion: reduce)')
export function useSize<T extends Element>(): [RefObject<T | null>, { w: number; h: number }] {
  const ref = useRef<T>(null), [s, set] = useState({ w: 0, h: 0 })
  useEffect(() => {
    const o = new ResizeObserver(([e]) => set({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }))
    o.observe(ref.current!)
    return () => o.disconnect()
  }, [])
  return [ref, s]
}
export function useTitle(t: string) {
  useEffect(() => { document.title = t === 'NEURAL' ? t : `${t} | NEURAL` }, [t])
}
const KEY = 'neural.completed'
export const getDone = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] } }
export function markDone(id: string) { try { localStorage.setItem(KEY, JSON.stringify([...new Set([...getDone(), id])])) } catch { /* storage unavailable: progress is simply not kept */ } }

/** True once a page change has finished. Parts below the first screen wait for it, so the change itself stays smooth. */
export function useSettled() {
  const [ok, set] = useState(() => !document.documentElement.dataset.go)
  useEffect(() => { if (ok) return; const t = setInterval(() => { if (!document.documentElement.dataset.go) { clearInterval(t); set(true) } }, 80); return () => clearInterval(t) }, [ok])
  return ok
}
/** Fetches the pages a reader is about to open once this one has come to rest. */
export function usePrepare(key: string, get: () => void) { useEffect(() => { const t = setTimeout(() => (window.requestIdleCallback ?? setTimeout)(get), 1400); return () => clearTimeout(t) }, [key]) } // eslint-disable-line react-hooks/exhaustive-deps
