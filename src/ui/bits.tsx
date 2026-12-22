import { Link } from 'react-router'
import { concept } from '../content/concepts'
import { LESSONS } from '../content/lessons'
import type { Paper } from '../content/papers'

export function PaperList({ items }: { items: Paper[] }) {
  return <ul className="papers">{items.map((p) => <li key={p.id} id={p.id}><time>{p.year}</time><div><h3>{p.title}</h3><p className="by">{p.by}</p></div><div><p className="why">{p.why}</p><div className="acts"><a className="link" href={p.url} target="_blank" rel="noreferrer">Read the paper<span className="sr"> (opens in a new tab)</span></a><Link className="link" to={`/learn/${p.lesson}`}>{LESSONS.find((l) => l.id === p.lesson)!.title} lesson</Link></div></div></li>)}</ul>
}
export function ConceptList({ ids }: { ids: string[] }) {
  return <ul className="concepts">{ids.map((id) => { const c = concept(id); return <li key={id}><Link to={`/explore?concept=${id}`}><b>{c.name}</b><p>{c.def}</p></Link></li> })}</ul>
}
