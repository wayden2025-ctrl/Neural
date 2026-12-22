import type { TfTrace } from '../engine/transformer'
import Petals from '../worlds/Petals'
import { Clock } from '../worlds/stage'
import { Scene } from './Scene'
/** The sentence as a line, with every head's attention arching around it. Picking a head or a word brings out its arcs. */
export default function Attention3D({ tr, head, row }: { tr: TfTrace; head: number; row: number }) {
  return <Scene label="Attention arcs" height={420} camera={[2, 3.2, 12]} target={[0, 1.05, 0]} aspect={1.95} maxDistance={26} alive fallback="3D is unavailable here. The heatmap below shows the same attention."><Clock><Petals tr={tr} head={head} row={row} /></Clock></Scene>
}
