import katex from 'katex'
import { expect, it } from 'vitest'
import src from '../src/content/lessons.tsx?raw'
import { OPTIMIZERS, SURFACES } from '../src/engine/optim'
const colored = (s: string) => s.replace(/\\([wsg])\{/g, '\\textcolor{#4F47C4}{')
it('every equation in the lessons parses', () => {
  const eqs = [...src.matchAll(/<T(?: block)?>\{(['"])(.*?)\1\}<\/T>/g)].map((m) => m[2].replaceAll('\\\\', '\\').replaceAll("\\'", "'"))
  expect(eqs.length).toBeGreaterThan(40)
  for (const e of [...eqs, ...Object.values(OPTIMIZERS).map((o) => o.tex), ...SURFACES.map((s) => s.tex)]) expect(() => katex.renderToString(colored(e), { throwOnError: true, displayMode: true }), e).not.toThrow()
})
