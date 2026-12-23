import { Link, useParams } from 'react-router'
import { lab } from '../content/labs'
import { Cta } from '../ui/Cta'
import { LabWorld, useWorlds } from '../worlds/World'
import { PageTop } from '../ui/PageTop'
import { LAB_GUIDE } from '../guide/steps'
import { LabReel } from '../beads/LabReel'
import { Needs } from '../ui/Needs'
import { usePrepare, useSettled, useTitle } from '../ui/hooks'
import { load } from '../ui/glide'
import NotFound from './NotFound'

/** A lab's front page: one screen, one question. The lab itself is the next page, and scrolling on leads into the other labs. */
export default function LabPage() {
  const { id = '' } = useParams(), l = lab(id), deep = useWorlds(), settled = useSettled()
  usePrepare(id, () => { void load(`/labs/${id}/play`) })
  useTitle(l?.name ?? 'Not found')
  if (!l) return <NotFound />
  const words = <><p className="ask">{l.ask}</p><p className="lead">{l.lead}</p><Cta to={`/labs/${l.id}/play`} kind="sun">Start the lab</Cta><Link className="link to-lab" to={`/learn/${LAB_GUIDE[l.id].of}/start?lab=${l.id}`}>New to this? Start from zero</Link><Needs l={l} /></>
  return <>{deep ? <LabWorld key={l.id} id={l.id} title={l.name}>{words}</LabWorld> : <PageTop key={l.id} title={l.name} model={l.id}>{words}</PageTop>}
    {settled && <LabReel key={'r' + l.id} from={l} open={<><h2>Want a different lab?</h2><p className="lead">Keep scrolling. There are eight more.</p></>} />}</>
}
