import { useEffect, useRef } from 'react'
import { DEEP } from '../worlds/beats'
import { useReduced } from './hooks'
/** A recording of a lab's own 3D view, made by tools/shots. The still comes first; the movement plays while someone points at it. */
export function LabShot({ id, className = '' }: { id: string; className?: string }) {
  const v = useRef<HTMLVideoElement>(null), reduced = useReduced(), lean = !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData, still = reduced || lean
  // A playing video holds the whole page to its own 30 frames a second, so it moves only while someone points at it.
  useEffect(() => {
    const el = v.current, card = el?.closest('a') ?? el?.parentElement; if (!el || !card) return
    const on = () => { el.play().catch(() => {}) }, off = () => { el.pause(); el.classList.remove('on') }
    card.addEventListener('pointerenter', on); card.addEventListener('focus', on); card.addEventListener('pointerleave', off); card.addEventListener('blur', off)
    return () => { card.removeEventListener('pointerenter', on); card.removeEventListener('focus', on); card.removeEventListener('pointerleave', off); card.removeEventListener('blur', off) }
  }, [still])
  return <div className={'shot ' + className} data-model style={{ '--sky': DEEP[id].bg } as React.CSSProperties}>
    <img src={`/labs/${id}.webp`} width={1200} height={800} alt="" loading="lazy" decoding="async" />
    {!still && <video ref={v} src={`/labs/${id}.mp4`} muted loop playsInline preload="none" aria-hidden tabIndex={-1} onPlaying={(e) => e.currentTarget.classList.add('on')} />}
  </div>
}
