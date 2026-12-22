import { lazy, Suspense, type CSSProperties } from 'react'
import { Backdrop } from '../ui/Backdrop'
import { hue, hueVars } from '../ui/topics'
const load = () => import('./models')
const Model = lazy(load)
/** A 3D model on its topic color. Loads after the page, so text and buttons come first. */
export function Show({ id, className = '', style, side }: { id: string; side?: boolean; className?: string; style?: CSSProperties }) { return <div className={'show ' + className} data-model style={{ ...hueVars(id), ...style }}>{!/\bbare\b/.test(className) && <Backdrop art={hue(id).art} />}<Suspense fallback={null}><Model id={id} side={side} /></Suspense></div> }
