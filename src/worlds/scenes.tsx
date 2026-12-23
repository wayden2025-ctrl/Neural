import type { MotionValue } from 'motion/react'
import Blame from './Blame'
import Climb from './Climb'
import Fold from './Fold'
import Petals from './Petals'
import Reader from './Reader'
import Scan from './Scan'
import Swarm from './Swarm'
import Tower from './Tower'
import Waves from './Waves'
import { DEEP, SHOTS } from './beats'
import { Dust } from './parts'
import { Orbits } from '../show/detail'
import { Stage } from './stage'

const SCENES = { 'neural-network': Fold, 'gradient-descent': Swarm, backpropagation: Blame, cnn: Reader, attention: Petals, transformer: Tower, 'reinforcement-learning': Climb, filters: Scan, surfaces: Waves } as Record<string, React.ComponentType<{ staged?: boolean }>>
/** One world on its stage. With `staged` the scroll drives it, and without it the scene loops by itself. */
export default function Scene({ id, p, seen, staged }: { id: string; p?: MotionValue<number>; seen: boolean; staged?: boolean }) {
  const S = SCENES[id]
  return <Stage p={p} seen={seen} shots={SHOTS[id]} aside={!staged}><Dust color={DEEP[id].dust} n={1100} /><Orbits r={7.2} color={DEEP[id].dust} /><S staged={staged} /></Stage>
}
