import { Suspense, useRef, useState } from 'react'
import { useParams } from 'react-router'
import { lab, LABS } from '../content/labs'
import { lesson } from '../content/lessons'
import { Words } from '../ui/Rise'
import { CtaButton } from '../ui/Cta'
import { glideTo } from '../ui/glide'
import { deepVars, LabWorld, useWorlds } from '../worlds/World'
import { Onward } from '../beads/Onward'
import { LAB_SHAPE, WORD } from '../beads/looks'
import { Backdrop } from '../ui/Backdrop'
import { hue, hueVars } from '../ui/topics'
import { useTitle } from '../ui/hooks'
import { Icon } from '../ui/controls'
import NotFound from './NotFound'
/** The question from the top of the page, answered once the reader asks. */
function Answer({ q, a }: { q: string; a: string }) {
  const [open, set] = useState(false)
  return <section className="answer"><h2>{q}</h2><div aria-live="polite">{open ? <p>{a}</p> : <p>Try to find out in the lab first. Then compare.</p>}</div>{!open && <button type="button" className="btn primary lg" onClick={() => set(true)}><Icon name="plus" />Show the answer</button>}</section>
}
export default function LabPage() {
  const { id = '' } = useParams(), l = lab(id), deep = useWorlds(), bench = useRef<HTMLDivElement>(null)
  useTitle(l?.name ?? 'Not found')
  if (!l) return <NotFound />
  const le = lesson(l.lesson ?? ''), nx = LABS[(LABS.indexOf(l) + 1) % LABS.length]
  return <>{deep ? <LabWorld key={'w' + l.id} id={l.id} title={l.name}><p className="ask">{l.ask}</p><p className="lead">{l.lead}</p><CtaButton onClick={() => bench.current && glideTo(bench.current.querySelector<HTMLElement>('.lab') ?? bench.current)}>Start the lab</CtaButton></LabWorld> : <header className="top lab-top" style={hueVars(l.id)}><Backdrop art={hue(l.id).art} /><div className="wrap lab-h"><Words key={l.id} as="h1" now>{l.name}</Words><div><p className="ask">{l.ask}</p><p>{l.lead}</p></div></div></header>}<div className={'wash' + (deep ? ' bench-over' : '')} style={deepVars(l.id)}><Backdrop art={hue(l.id).art} /><div className="wrap page" ref={bench}>
    <Suspense fallback={<div className="lab" style={{ minHeight: 620 }} />}><l.C key={l.id} /></Suspense>
    <Answer key={'a' + l.id} q={l.ask} a={l.answer} /></div></div>
    <Onward key={'o' + l.id} from={LAB_SHAPE[l.id]} to={LAB_SHAPE[nx.id]} word={WORD[nx.id]} said={l.name} line={l.line} next={{ kind: 'Next lab', title: nx.ask, line: nx.name, act: 'Open the lab', href: `/labs/${nx.id}` }} also={le && { label: `Learn how this one works: ${le.title.toLowerCase()}`, href: `/learn/${le.id}` }} /></>
}
