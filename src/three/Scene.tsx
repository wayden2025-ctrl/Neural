import { Component, Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import type { PerspectiveCamera } from 'three'
import { OrbitControls } from '@react-three/drei'
import type { ComponentRef } from 'react'
import { Icon } from '../ui/controls'
import { useMedia, useReduced, webgl } from '../ui/hooks'
import { inTurn } from '../show/kit'
import { Warm } from '../show/studio'
import { Dust } from '../worlds/parts'
import { Pace, useSharp } from '../worlds/stage'

class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() { return this.state.bad ? this.props.fallback : this.props.children }
}

/** On narrow screens, widen the view so the full width of the scene still fits. */
function Fit({ fov, aspect }: { fov: number; aspect: number }) {
  const cam = useThree((s) => s.camera) as PerspectiveCamera, { width, height } = useThree((s) => s.size), invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    cam.fov = (Math.atan(Math.tan((fov * Math.PI) / 360) * Math.max(1, aspect / (width / height))) * 360) / Math.PI
    cam.updateProjectionMatrix(); invalidate()
  }, [cam, width, height, fov, aspect, invalidate])
  return null
}

/**
 * Shared 3D stage: the topic's deep colors behind it, orbit/pan/zoom, keyboard control, and a text fallback without WebGL.
 * It starts when it is about to come into view, and with `alive` it keeps drawing only while it can be seen.
 * The wheel zooms only after the scene is clicked, and touch orbiting starts only after a tap, so the page still scrolls.
 */
export function Scene({ children, label, camera = [6, 4, 8], target = [0, 0, 0], fallback, height, minDistance = 3, maxDistance = 30, fov = 36, aspect = 1.4, alive = false }: {
  children: ReactNode; label: string; camera?: [number, number, number]; target?: [number, number, number]; fallback?: ReactNode; height?: number; minDistance?: number; maxDistance?: number; fov?: number; aspect?: number; alive?: boolean
}) {
  const box = useRef<HTMLDivElement>(null), ctl = useRef<ComponentRef<typeof OrbitControls>>(null)
  const small = useMedia('(max-width: 720px)'), h = small ? Math.min(height ?? 340, 340) : height
  const touch = useMedia('(pointer: coarse)'), [live, setLive] = useState(false), [go, setGo] = useState(false), [seen, setSeen] = useState(false), [ready, setReady] = useState(false), reduced = useReduced(), [sharp, setSharp] = useSharp(touch ? 1.4 : 1.6)
  useEffect(() => {
    if (!box.current) return
    let drop = () => {}, begun = false; const near = new IntersectionObserver(([e]) => { if (e.isIntersecting && !begun) { begun = true; drop = inTurn(() => setGo(true)) } }, { rootMargin: '300px' }), see = new IntersectionObserver(([e]) => setSeen(e.isIntersecting))
    near.observe(box.current); see.observe(box.current); return () => { drop(); near.disconnect(); see.disconnect() }
  }, [])
  useEffect(() => {
    const off = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setLive(false) }
    document.addEventListener('pointerdown', off)
    return () => document.removeEventListener('pointerdown', off)
  }, [])
  const zoom = (k: number) => {
    const c = ctl.current
    if (!c) return
    const d = c.object.position.clone().sub(c.target)
    d.setLength(Math.min(maxDistance, Math.max(minDistance, d.length() * k)))
    c.object.position.copy(c.target).add(d); c.update()
  }
  const turn = (a: number, p: number) => { const c = ctl.current; if (c) { c.setAzimuthalAngle(c.getAzimuthalAngle() + a); c.setPolarAngle(c.getPolarAngle() + p) } }
  const alt = <div className="scene-fallback"><div>{fallback ?? 'This view needs WebGL, which is not available in this browser. The 2D diagrams and explanations on this page cover the same ideas.'}</div></div>
  if (!webgl) return <div className="scene" style={{ height: h }}>{alt}</div>
  return (
    <div ref={box} className={'scene' + (live ? ' live' : '') + (ready ? ' ready' : '')} style={{ height: h }} tabIndex={0} role="group" aria-label={`${label}. 3D view: arrow keys rotate, plus and minus zoom.`}
      onPointerDown={() => !touch && setLive(true)} onClick={() => setLive(true)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return
        const k = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key]
        if (k) { turn(k[0], k[1]); e.preventDefault() } else if (e.key === '+' || e.key === '=') zoom(0.88); else if (e.key === '-') zoom(1.14)
      }}>
      {go && <Guard fallback={alt}>
        <Canvas flat frameloop={!ready ? 'never' : !alive || reduced ? 'demand' : seen ? 'always' : 'never'} dpr={sharp} camera={{ position: camera, fov, near: 0.1, far: 200 }} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }} aria-hidden>
          <Warm done={() => setReady(true)} />
          {alive && <Pace set={setSharp} />}<Dust color="#C9C4FF" n={150} size={maxDistance * 0.3} />
          <ambientLight intensity={2.1} /><directionalLight position={[6, 10, 8]} intensity={1.5} /><directionalLight position={[-6, 4, -6]} intensity={1.2} color="#7FD8FF" /><directionalLight position={[7, -2, -4]} intensity={0.9} color="#FF9AC8" />
          <OrbitControls ref={ctl} makeDefault enableDamping dampingFactor={0.12} enableZoom={live} enableRotate={!touch || live} enablePan={!touch || live} target={target} minDistance={minDistance} maxDistance={maxDistance} />
          <Fit fov={fov} aspect={aspect} />
          <Suspense fallback={null}>{children}</Suspense>
        </Canvas>
      </Guard>}
      {!live && <div className="scene-hint">{touch ? 'Tap to orbit and pinch' : 'Drag to orbit, click then scroll to zoom'}</div>}
      <div className="scene-tools">
        <button type="button" className="btn icon" aria-label="Zoom in" onClick={() => zoom(0.82)}><Icon name="plus" /></button>
        <button type="button" className="btn icon" aria-label="Zoom out" onClick={() => zoom(1.22)}><Icon name="minus" /></button>
        <button type="button" className="btn icon" aria-label="Reset view" onClick={() => ctl.current?.reset()}><Icon name="home" /></button>
      </div>
    </div>
  )
}
