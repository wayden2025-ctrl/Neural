import { useEffect, useRef } from 'react'
import { DEEP } from '../worlds/beats'
import { useReduced } from './hooks'
/** A recording of a lab's own 3D view, made by tools/shots. The still comes first; the movement plays only while it can be seen. */
export function LabShot({ id, className = '' }: { id: string; className?: string }) {
  const v = useRef<HTMLVideoElement>(null), reduced = useReduced(), lean = !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData, still = reduced || lean
  useEffect(() => {
    const el = v.current; if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) el.play().catch(() => {}); else el.pause() }, { threshold: 0.25 })
    io.observe(el); return () => io.disconnect()
  }, [still])
  return <div className={'shot ' + className} data-model style={{ '--sky': DEEP[id].bg } as React.CSSProperties}>
    <img src={`/labs/${id}.webp`} width={1200} height={800} alt="" loading="lazy" decoding="async" />
    {!still && <video ref={v} src={`/labs/${id}.mp4`} muted loop playsInline preload="none" aria-hidden tabIndex={-1} onPlaying={(e) => e.currentTarget.classList.add('on')} />}
  </div>
}
