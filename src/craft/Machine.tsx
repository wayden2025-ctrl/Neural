import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import type { Q, World } from '../engine/gridworld'
import { SEVEN, type Spot } from '../guide/logic'
import type { Dial, Kind } from '../guide/steps'
import { Warm } from '../show/studio'
import { Pace, useSharp } from '../worlds/stage'
import { TALK } from '../guide/talk'
import Flaps from './Flaps'
import Marbles from './Marbles'
import Valley from './Valley'
import Watch from './Watch'
import Maze from './Mouse'
import Pins from './Pins'
import { Rig, still, type V3 } from './stage'

export interface MachineProps { kind: Kind; step: number; dial: Record<Dial, number>; turn: number; at: Spot; trail: Spot[]; rate: number; px: number[] | null; paint: (p: number[]) => void; pick: number; choose: (i: number) => void; wind: (by: number) => void; place: (s: Spot) => void; world: World; q: Q; pos: number }
/** Where the camera stands and looks on each slide. */
const VIEWS: Record<Kind, [V3, V3][]> = {
  neural: [[[1.2, 6.2, 9.6], [-0.2, 4.7, 0]], [[-1.4, 5, 9.4], [-0.1, 4.2, 0]], [[0.6, 4.6, 12], [0, 3, 0]], [[3, 2.8, 9.4], [0.7, 1.9, 0]], [[-0.8, 5.2, 12.2], [0.1, 3, 0]], [[1.6, 5.4, 19], [0.6, 4.4, -2]]],
  vision: [[[1.8, 3.5, 8.6], [0, 2.8, 0]], [[-1.6, 3.4, 8.6], [0, 2.8, 0]], [[0.8, 3.9, 11.6], [-0.1, 2.8, 0]], [[2.4, 4.2, 12], [-0.1, 2.8, 0]], [[0.6, 4.6, 16.4], [-0.35, 2.7, 0]], [[-1.4, 4, 16], [-0.3, 2.7, 0]]],
  words: [[[1.8, 2.7, 10.4], [0.1, 2.35, 0]], [[-2.4, 3, 9.8], [0, 2.4, 0]], [[3.4, 4, 9.8], [0, 2.4, 0]], [[-3.6, 4.2, 9.6], [0, 2.4, 0]], [[2.2, 2.2, 8.8], [0.2, 2.3, 0]], [[-1.4, 3.6, 11.2], [0, 2.3, 0]]],
  robot: [[[-4.6, 4.2, 8], [-0.7, 1.1, 0.7]], [[0.4, 10.6, 9.4], [0, 0.9, 0]], [[3.4, 7.6, 11.4], [-0.2, 1, 0]], [[-2, 10.4, 9.8], [-0.1, 0.9, 0]], [[1, 10, 10.4], [-0.1, 0.9, 0]], [[-3.6, 8.6, 11.2], [-0.2, 0.9, 0]]],
  gears: [[[-2.8, 5, 12], [-0.3, 4.3, 0]], [[0.4, 3.6, 12.4], [-0.2, 4.1, 0]], [[2.6, 5.6, 12.2], [0.1, 4.7, 0]], [[-2.2, 6, 12.4], [-0.1, 4.5, 0]], [[1.4, 4.6, 12.2], [0, 4.7, 0]], [[-1.6, 5.6, 17], [0.6, 5, 0]]],
  descent: [[[8, 8.2, 13.2], [0, 1.9, 0]], [[1.6, 6, 5.2], [-1.5, 2.6, -1.4]], [[3.6, 7.2, 8], [-0.7, 1.9, -0.7]], [[6, 9.8, 12], [0, 1.6, 0]], [[3.4, 11, 11.8], [0, 1.5, 0]], [[-5.4, 11, 12.4], [0, 1.6, 0]]],
}
export default function Machine(o: MachineProps) {
  const [ready, setReady] = useState(false), [sharp, setSharp] = useSharp(1.5), views = VIEWS[o.kind], px = o.px ?? SEVEN
  return <div className={'start-3d' + (ready ? ' ready' : '')} aria-hidden><Canvas shadows="percentage" frameloop={ready || still() ? 'always' : 'never'} dpr={sharp} camera={{ position: views[0][0], fov: 34, near: 0.1, far: 80 }} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}>
    <Warm done={() => setReady(true)} /><Pace set={setSharp} /><Rig views={views} step={o.step} />
    {o.kind === 'gears' ? <Watch step={o.step} turn={o.turn} wind={o.wind} /> : o.kind === 'descent' ? <Valley step={o.step} at={o.at} trail={o.trail} rate={o.rate} place={o.place} /> : o.kind === 'vision' ? <Pins step={o.step} v={o.dial.window} px={px} paint={o.paint} /> : o.kind === 'words' ? <Flaps step={o.step} pick={o.pick < 0 ? TALK.words.length - 1 : o.pick} choose={o.choose} /> : o.kind === 'robot' ? <Maze step={o.step} world={o.world} q={o.q} pos={o.pos} /> : <Marbles step={o.step} sun={o.dial.sun} care={o.dial.care} />}
  </Canvas></div>
}
