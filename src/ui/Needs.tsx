import { Link } from 'react-router'
import { lab, type LabInfo } from '../content/labs'
/** Which labs to do before this one, and what each one teaches that this one uses. */
export function Needs({ l }: { l: LabInfo }) {
  if (!l.needs) return <p className="needs none">You can start here. No other lab needed first.</p>
  return <div className="needs"><p>{l.needs.length > 1 ? 'Do these labs first' : 'Do this lab first'}</p><ul>{l.needs.map((n) => <li key={n.id}><Link to={`/labs/${n.id}`}>{lab(n.id)!.name}</Link> <span>to learn {n.why}</span></li>)}</ul></div>
}
