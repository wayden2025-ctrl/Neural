import { useEffect, useLayoutEffect, useState } from 'react'
import { useThree } from '@react-three/fiber'
import { Stage } from './kit'
import { Awake, CAM, Shape } from './models'

/** One stage for the whole card deck. The models are built one at a time and stay, so turning to the next card costs nothing. */
export default function Deck3D({ ids, front }: { ids: string[]; front: number }) {
  return <Stage camera={CAM[ids[0]]} turn={0.3}><Eye id={ids[front]} /><Models ids={ids} front={front} /></Stage>
}
function Eye({ id }: { id: string }) {
  const cam = useThree((s) => s.camera); useLayoutEffect(() => { cam.position.set(...CAM[id]); cam.lookAt(0, 0, 0) }, [cam, id]); return null
}
function Models({ ids, front }: { ids: string[]; front: number }) {
  const [built, setBuilt] = useState(() => new Set([front]))
  useEffect(() => { setBuilt((b) => (b.has(front) ? b : new Set(b).add(front))) }, [front])
  useEffect(() => { const k = ids.findIndex((_, i) => !built.has(i)); if (k < 0) return; const t = setTimeout(() => setBuilt((b) => new Set(b).add(k)), 350); return () => clearTimeout(t) }, [built, ids])
  return <>{ids.map((id, i) => built.has(i) && <Awake.Provider key={id} value={i === front}><group visible={i === front}><Shape id={id} /></group></Awake.Provider>)}</>
}
