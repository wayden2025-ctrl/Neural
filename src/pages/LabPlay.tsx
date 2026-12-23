import { Suspense, useState } from 'react'
import { Link, useParams } from 'react-router'
import { lab } from '../content/labs'
import { lesson } from '../content/lessons'
import { deepVars } from '../worlds/World'
import { LabReel } from '../beads/LabReel'
import { Needs } from '../ui/Needs'
import { LAB_GUIDE } from '../guide/steps'
import { useSettled, useTitle } from '../ui/hooks'
import NotFound from './NotFound'

/** The question from the front page, answered once the reader asks. */
function Answer({ q, a }: { q: string; a: string }) {
  const [open, set] = useState(false)
  return <section className="answer"><h2>{q}</h2><div aria-live="polite">{open ? <p>{a}</p> : <p>Try it first. Then compare.</p>}</div>{!open && <button type="button" className="btn primary lg" onClick={() => set(true)}>Show the answer</button>}</section>
}
/** The lab itself, on its own page under the same sky as its front page. */
export default function LabPlay() {
  const { id = '' } = useParams(), l = lab(id), settled = useSettled()
  useTitle(l ? `${l.name}, the lab` : 'Not found')
  if (!l) return <NotFound />
  const le = lesson(l.lesson ?? ''), g = LAB_GUIDE[l.id]
  return <div className="play" style={deepVars(l.id)}><div className="world-bg play-sky" aria-hidden />
    <div className="play-in"><div className="wrap">
      <header className="play-top"><Link className="play-back" to={`/labs/${l.id}`}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20 12H5M11 5l-7 7 7 7" /></svg>Back</Link><h1>{l.name}</h1><p>{g.here}</p><Link className="link" to={`/learn/${g.of}/start?lab=${l.id}`}>New to this?</Link>{l.needs && <Needs l={l} />}</header>
      <Suspense fallback={<div className="lab" style={{ minHeight: 620 }} />}><l.C key={l.id} /></Suspense>
      <Answer key={'a' + l.id} q={l.ask} a={l.answer} />
    </div></div>
    {settled && <LabReel key={'o' + l.id} from={l} open={<><h2>Ready for another lab?</h2><p className="lead">Keep scrolling to choose one.</p>{le && <div className="acts"><Link className="link" to={`/learn/${le.id}`}>Read the lesson: {le.title.toLowerCase()}</Link></div>}</>} />}
  </div>
}
