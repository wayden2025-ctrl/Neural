import katex from 'katex'
import 'katex/dist/katex.min.css'
import { useMemo } from 'react'

/** Colours match the diagrams: \w weights, \s signals, \g gradients and errors. */
const COLOR: Record<string, string> = { w: '#4F47C4', s: '#1F67C4', g: '#B4521A' }
export function Tex({ children, block }: { children: string; block?: boolean }) {
  const html = useMemo(() => katex.renderToString(children.replace(/\\([wsg])\{/g, (_, k: string) => `\\textcolor{${COLOR[k]}}{`), { displayMode: block, throwOnError: false }), [children, block])
  return block ? <div className="eq" tabIndex={0} dangerouslySetInnerHTML={{ __html: html }} /> : <span dangerouslySetInnerHTML={{ __html: html }} />
}
