import { lazy } from 'react'
import { Link } from 'react-router'
import { LOOKS } from '../beads/looks'
import { Stage } from '../beads/Stage'
import { Shout } from '../ui/Cta'
import { Words } from '../ui/Rise'
import { useTitle } from '../ui/hooks'
const Beads = lazy(() => import('../beads/Shared')), IDS = ['maze'], LOOK = [LOOKS.maze]
export default function NotFound() {
  useTitle('Not found')
  return <Stage beads={Beads} ids={IDS} plates={LOOK} stories={[]} label="Not found" behind={() => null} open={<><Words as="h1" now>Wrong turn</Words><p className="lead">This page does not exist. The address may have changed.</p><div className="acts"><Shout to="/learn">Go to the lessons</Shout><Link className="link" to="/labs">Go to the labs</Link></div></>} />
}
