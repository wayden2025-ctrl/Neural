import { useEffect, useLayoutEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { Color, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene } from 'three'

type V3 = [number, number, number]
const PANELS: [number, string, V3, V3, [number, number]][] = [
  [5, '#FFFFFF', [0, 6, 2], [Math.PI / 2, 0, 0], [10, 5]], [2.4, '#FFFFFF', [-6, 1, 3], [0, Math.PI / 2, 0], [8, 3]], [3, '#8FE4FF', [-3, 2, -6], [0, 0, 0], [2, 6]], [3, '#FFB0D4', [4, -1, -6], [0, 0, 0], [2, 6]], [2, '#FFE2C8', [6, 0, 3], [0, -Math.PI / 2, 0], [8, 3]],
]
/** Soft-box reflections, drawn once when the scene is built so that nothing has to be rebuilt on the first frame. */
export function Reflections({ power = 1 }: { power?: number }) {
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene)
  useLayoutEffect(() => {
    const room = new Scene(), geo = new PlaneGeometry(1, 1); room.background = new Color('#B9BEDD')
    for (const [k, c, p, r, s] of PANELS) { const m = new Mesh(geo, new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: DoubleSide, toneMapped: false })); m.position.set(...p); m.rotation.set(...r); m.scale.set(s[0], s[1], 1); room.add(m) }
    const make = new PMREMGenerator(gl), map = make.fromScene(room); scene.environment = map.texture; scene.environmentIntensity = power
    room.children.forEach((m) => ((m as Mesh).material as MeshBasicMaterial).dispose()); geo.dispose(); make.dispose()
    return () => { scene.environment = null; map.dispose() }
  }, [gl, scene, power])
  return null
}
/** Prepares every material away from the main thread, then says so. Until then the canvas draws nothing, so scrolling never waits for it. */
export function Warm({ done }: { done: () => void }) {
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene), camera = useThree((s) => s.camera), draw = useThree((s) => s.invalidate)
  useEffect(() => { let live = true; const end = () => { if (live) { live = false; done(); setTimeout(draw, 40); setTimeout(draw, 200) } }; const t = setTimeout(end, 2500); gl.compileAsync(scene, camera).then(end, end); return () => { live = false; clearTimeout(t) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}
