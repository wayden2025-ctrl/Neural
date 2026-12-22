import type { ReactNode } from 'react'
import { Show } from '../show/Show'
import { Words } from './Rise'
import { Backdrop } from './Backdrop'
import { hue, hueVars } from './topics'
/** Colored page opening: words on the left, a moving 3D model of the topic on the right. */
export function PageTop({ title, model, children }: { title: string; model: string; children: ReactNode }) {
  return <header className="top" style={hueVars(model)}><Backdrop art={hue(model).art} glow /><div className="wrap top-in"><div><Words as="h1" now>{title}</Words>{children}</div><Show id={model} className="bare" style={{ viewTransitionName: 'model' }} /></div></header>
}
