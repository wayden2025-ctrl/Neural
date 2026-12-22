import type { ReactNode } from 'react'
import { Link } from 'react-router'
/** Main action. The mark is a tiny network: on hover, a signal runs down each wire to the point of the arrow. */
type Kind = 'sun' | 'line' | 'deep'
export const Cta = ({ to, kind = 'deep', children }: { to: string; kind?: Kind; children: ReactNode }) => <Link to={to} className={`cta ${kind}`}><Face>{children}</Face></Link>
/** The main action as large words: an underline that redraws and an arrow that steps forward. No button around it. */
export const Shout = ({ to, kind = 'ink', children }: { to: string; kind?: 'sun' | 'ink' | 'pale'; children: string }) => { const w = children.split(' '), end = w.pop(); return <Link to={to} className={`shout ${kind}`}><span>{w.join(' ')} <b>{end}<svg viewBox="0 0 30 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 12h23M17 3l9.5 9L17 21" /></svg></b></span></Link> }
/** The same key for an action on this page. */
export const CtaButton = ({ onClick, kind = 'sun', children }: { onClick: () => void; kind?: Kind; children: ReactNode }) => <button type="button" onClick={onClick} className={`cta ${kind}`}><Face>{children}</Face></button>
const Face = ({ children }: { children: ReactNode }) => <><span>{children}</span><i aria-hidden>
  <svg viewBox="0 0 28 24" fill="none" stroke="currentColor" strokeLinecap="round"><g strokeWidth="1.8" opacity=".5"><path d="M5 4 22 12M5 12h17M5 20l17-8" /></g><g className="sig" strokeWidth="2.4"><path pathLength="1" d="M5 4 22 12" /><path pathLength="1" d="M5 12h17" /><path pathLength="1" d="m5 20 17-8" /></g><g fill="currentColor" stroke="none"><circle cx="5" cy="4" r="2.5" /><circle cx="5" cy="12" r="2.5" /><circle cx="5" cy="20" r="2.5" /><circle className="tip" cx="22.5" cy="12" r="3.7" /></g></svg>
</i></>
