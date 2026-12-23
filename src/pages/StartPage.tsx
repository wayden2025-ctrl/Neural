import { useParams, useSearchParams } from 'react-router'
import { lab } from '../content/labs'
import { lesson } from '../content/lessons'
import Guide from '../guide/Guide'
import { deepVars } from '../worlds/World'
import { useTitle } from '../ui/hooks'
import NotFound from './NotFound'

/** A topic from zero: full-screen slides, one idea on each. */
export default function StartPage() {
  const { id = '' } = useParams(), [q] = useSearchParams(), l = lesson(id)
  useTitle(l ? `${l.title}, from zero` : 'Not found')
  if (!l) return <NotFound />
  const from = lab(q.get('lab') ?? ''), room = from ?? lab(l.labId)!
  return <div className="start" style={deepVars(room.id)}><div className="world-bg play-sky" aria-hidden /><Guide key={l.id} of={l.id} lab={room.id} lesson={l.id} back={from ? `/labs/${from.id}` : `/learn/${l.id}`} labFirst={!!from} /></div>
}
