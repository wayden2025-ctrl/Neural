import { lazy, Suspense } from 'react'
const Draw = lazy(() => import('./previews').then((m) => ({ default: m.Preview })))
/** Thumbnails load after the page so their model weights do not delay it. */
export function Preview({ id }: { id: string }) { return <Suspense fallback={null}><Draw id={id} /></Suspense> }
