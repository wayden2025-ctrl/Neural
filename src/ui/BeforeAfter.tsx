import { useState } from 'react'
import { CHECKS } from '../content/checks'

type Picks = (number | null)[]
interface Saved { before: Picks; after: Picks }
const empty = (): Saved => ({ before: [null, null], after: [null, null] })
const full = (p: Picks) => p.every((v) => v !== null)

/** Answers stay in this browser only, so the "before" score survives a reload. */
export function useCheck(id: string) {
  const key = `neural.check.${id}`, qs = CHECKS[id]
  const [s, set] = useState<Saved>(() => { try { return JSON.parse(localStorage.getItem(key) ?? '') as Saved } catch { return empty() } })
  const save = (next: Saved) => { set(next); try { localStorage.setItem(key, JSON.stringify(next)) } catch { /* storage unavailable: answers last until the page closes */ } }
  const score = (p: Picks) => p.filter((v, i) => v === qs[i].answer).length
  return {
    qs, ...s, asked: full(s.before), done: full(s.after), was: score(s.before), now: score(s.after),
    pick: (when: keyof Saved, i: number, j: number) => save({ ...s, [when]: s[when].map((v, k) => (k === i ? j : v)) }),
    clear: () => save(empty()),
  }
}
type State = ReturnType<typeof useCheck>

function Ask({ c, when }: { c: State; when: keyof Saved }) {
  const picks = c[when], locked = full(picks), marked = when === 'after' && locked
  return <>{c.qs.map((q, i) => <fieldset key={q.q}><legend>{q.q}</legend>
    {q.options.map((o, j) => { const mine = picks[i] === j, ok = marked && j === q.answer, no = marked && mine && !ok
      return <button key={o} type="button" className={'opt' + (ok ? ' ok' : no ? ' no' : mine ? ' sel' : '')} aria-pressed={mine} aria-disabled={locked} onClick={() => { if (!locked) c.pick(when, i, j) }}>{o}{ok && <em>Correct</em>}{no && <em>Your answer</em>}</button> })}
  </fieldset>)}</>
}
export function Before({ c, go }: { c: State; go: () => void }) {
  return <div id="before" className="predict quiz"><h3>Before you start</h3><p className="small">Two quick questions. You will see them again at the end, so guessing is fine.</p>
    <Ask c={c} when="before" />
    <div aria-live="polite" className="row">{c.asked && <p>Saved.</p>}<button type="button" className="btn" onClick={go}>{c.asked ? 'Go to the experiment' : 'Skip to the experiment'}</button></div></div>
}
export function After({ c }: { c: State }) {
  if (!c.asked) return null
  return <div className="predict quiz"><h3>The same two questions again</h3>
    <Ask c={c} when="after" />
    <div aria-live="polite">{c.done && <div className="row"><p><b>Before: {c.was} of 2. Now: {c.now} of 2.</b></p><button type="button" className="btn" onClick={c.clear}>Clear my answers</button></div>}</div></div>
}
