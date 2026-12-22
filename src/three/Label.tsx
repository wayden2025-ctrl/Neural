import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3, type Group } from 'three'
type V3 = [number, number, number]
const v = new Vector3()
const ANCHOR = { center: 'translate(-50%,-50%)', right: 'translate(0,-50%)', above: 'translate(-50%,calc(-100% - 11px))' }
/** A DOM label pinned to a 3D position, so text stays sharp, selectable by keyboard, and in the page font. `minor` labels hide on narrow screens. */
export function Label({ at, children, sub, on, onClick, side = 'center', minor }: { at: V3; children: ReactNode; sub?: string; on?: boolean; onClick?: () => void; side?: keyof typeof ANCHOR; minor?: boolean }) {
  const ref = useRef<Group>(null), root = useRef<Root | null>(null), gl = useThree((s) => s.gl), invalidate = useThree((s) => s.invalidate), [el] = useState(() => document.createElement('div'))
  useEffect(() => {
    el.style.cssText = `position:absolute;left:0;top:0;pointer-events:${onClick ? 'auto' : 'none'}`
    gl.domElement.parentElement!.appendChild(el)
    const r = (root.current = createRoot(el))
    // Unmounting a nested root during React's commit is an error, so it waits a tick.
    return () => { el.remove(); setTimeout(() => r.unmount()) }
  }, [el, gl]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const body = <>{children}{sub && <small>{sub}</small>}</>
    root.current?.render(onClick ? <button type="button" className={'tag3' + (on ? ' on' : '')} aria-pressed={!!on} onClick={onClick}>{body}</button> : <div className={'tag3' + (on ? ' on' : '')}>{body}</div>)
    invalidate()
  })
  useFrame(({ camera, size }) => {
    if (!ref.current) return
    ref.current.getWorldPosition(v)
    const d = v.distanceTo(camera.position); v.project(camera)
    const narrow = size.width < 560; el.style.display = v.z > 1 || (minor && narrow) ? 'none' : ''
    el.style.zIndex = on ? '4' : d < 12 ? '3' : '2'
    let x = ((v.x + 1) / 2) * size.width
    if (narrow) { const w = el.offsetWidth, l = side === 'right' ? 0 : w / 2; x = Math.max(4 + l, Math.min(size.width - 4 - (w - l), x)) }
    el.style.transform = `translate(${x}px,${((1 - v.y) / 2) * size.height}px) ${ANCHOR[side]}`
  })
  return <group ref={ref} position={at} />
}
