import { Link } from 'react-router'
import { LABS, lab } from '../content/labs'
import { LabReel } from '../beads/LabReel'
import { LabShot } from '../ui/LabShot'
import { Shout } from '../ui/Cta'
import { Words } from '../ui/Rise'
import { useTitle } from '../ui/hooks'

export default function Labs() {
  useTitle('Labs')
  return <><LabReel open={<><Words as="h1" now>Labs</Words><p className="lead">Nine experiments. Scroll to look through them, or start with the first.</p><div className="acts"><Shout to="/labs/neural-network">Start with the first</Shout></div></>} />
    <section id="all" className="wrap after"><Words>All nine labs</Words><ul className="shots">{LABS.map((l) => <li key={l.id}><Link to={`/labs/${l.id}`}><LabShot id={l.id} /><h3>{l.ask}</h3><p><b>{l.name}.</b> {l.line}</p><p className="first">{l.needs ? <><b>Do first:</b> {l.needs.map((n) => lab(n.id)!.name).join(', ')}</> : 'No other lab needed first'}</p></Link></li>)}</ul></section></>
}
