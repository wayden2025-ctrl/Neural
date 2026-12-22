import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { motion } from 'motion/react'
import { concept, CONCEPTS, GROUPS, type Group } from '../content/concepts'
import { Segmented } from '../ui/controls'
import { useTitle } from '../ui/hooks'
import { LOOKS } from '../beads/looks'
import { Stage, Words3 } from '../beads/Stage'
import { glideTo } from '../ui/glide'
import { Words } from '../ui/Rise'
import { C } from '../ui/draw'
const Graph = lazy(() => import('../three/Graph3D')), Beads = lazy(() => import('../beads/Shared')), IDS = ['map', ...GROUPS], LOOK = IDS.map((id) => LOOKS[id]), BIG = ['', ...GROUPS]
const LINE: Record<Group, string> = { Foundations: 'The mathematics underneath', Learning: 'How a machine gets better', Vision: 'From pixels to things', Language: 'From words to meaning', Decisions: 'Learning by trying' }
export default function Explore() {
  useTitle('Explore')
  const [sp, setSp] = useSearchParams(), id = CONCEPTS.some((c) => c.id === sp.get('concept')) ? sp.get('concept')! : 'attention', c = concept(id), next = CONCEPTS.filter((x) => x.needs.includes(id)), [q, setQ] = useState(''), [g, setG] = useState<Group | 'All'>('All')
  const { key } = useLocation(), first = useRef(true), map = useRef<HTMLDivElement>(null), show = (i: string) => { pick(i); glideTo(map.current!) }
  // A link to one concept opens at the map. Picking inside the map leaves the page where it is.
  useEffect(() => { const r = map.current!.getBoundingClientRect(); if (sp.has('concept') && (r.top > innerHeight * 0.6 || r.bottom < innerHeight * 0.4)) glideTo(map.current!, first.current); first.current = false }, [key]) // eslint-disable-line
  const pick = (i: string) => setSp({ concept: i }, { replace: true, preventScrollReset: true }), list = CONCEPTS.filter((x) => (g === 'All' || x.group === g) && `${x.name} ${x.def}`.toLowerCase().includes(q.toLowerCase()))
  return <><Stage beads={Beads} ids={IDS} plates={LOOK} label="Groups of ideas" behind={(at) => <Words3 at={at} words={BIG} />}
    open={<><Words as="h1" now>Explore</Words><p className="lead">{CONCEPTS.length} ideas and what each one rests on. The simplest are on the left, and complete systems are on the right.</p><div className="acts"><Link className="link" to="#map" onClick={() => glideTo(map.current!)}>Go to the live map</Link></div></>}
    stories={GROUPS.map((k) => ({ id: k.toLowerCase(), name: k, see: LOOKS[k].see, body: (a, b) => <><motion.h2 style={{ y: a }}>{LINE[k]}</motion.h2><motion.ul className="ideas" style={{ y: b }}>{CONCEPTS.filter((x) => x.group === k).map((x) => <li key={x.id}><button type="button" onClick={() => show(x.id)}>{x.name}</button></li>)}</motion.ul></> }))} />
  <div className="wrap after" id="map" ref={map}><Words>Trace one idea</Words><p className="lead">Select any idea to see what it rests on and what it makes possible.</p>
    <div className="gl"><Suspense fallback={<div className="scene" />}><Graph id={id} onPick={pick} /></Suspense>
      <aside aria-live="polite"><h2>{c.name}</h2><p className="note" style={{ fontSize: 16 }}>{c.def}</p>
        <h3>Rests on</h3>{c.needs.length ? <div className="chips">{c.needs.map((n) => <button key={n} className="chip" onClick={() => pick(n)}>{concept(n).name}</button>)}</div> : <p className="small">Nothing here. This is a starting point.</p>}
        <h3>Leads to</h3>{next.length ? <div className="chips">{next.map((n) => <button key={n.id} className="chip" onClick={() => pick(n.id)}>{n.name}</button>)}</div> : <p className="small">The end of this branch, for now.</p>}
        <Link className="btn primary" style={{ marginTop: 24 }} to={c.to}>{c.to.startsWith('/labs') ? 'Try it in the lab' : 'Go to the lesson'}</Link>
        <div className="legend" style={{ marginTop: 24 }}><span><i style={{ background: C.accent }} />Selected</span><span><i style={{ background: C.blue }} />Rests on</span><span><i style={{ background: C.orange }} />Leads to</span></div></aside></div>
    <div className="sec-h" style={{ marginBottom: 16 }}><h2>All concepts</h2></div>
    <div className="filters"><input className="text-in" type="search" placeholder="Filter concepts" aria-label="Filter concepts" value={q} onChange={(e) => setQ(e.target.value)} /><div className="scroll-x"><Segmented<Group | 'All'> label="Group" value={g} onChange={setG} options={['All' as const, ...GROUPS].map((v) => ({ value: v, label: v }))} /></div></div>
    {list.length ? <ul className="concepts">{list.map((x) => <li key={x.id}><Link to={x.to}><b>{x.name}</b><p>{x.def}</p></Link></li>)}</ul> : <p className="muted">No concept matches that filter.</p>}</div></>
}
