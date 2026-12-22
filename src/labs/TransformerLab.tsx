import { lazy, Suspense, useMemo, useState } from 'react'
import { lm, PROMPTS } from '../engine/lm'
import { Select, Slider } from '../ui/controls'
const Exploded = lazy(() => import('../three/Transformer3D'))
export const PARTS: { id: string; name: string; what: string; why: string; shape: (T: number) => string }[] = [
  { id: 'emb', name: 'Embedding', what: 'Each token id is looked up in a table and its position vector is added.', why: 'Turns symbols into vectors that can be compared and combined.', shape: (T) => `${T} tokens \u00d7 64` },
  { id: 'a0', name: 'Attention, layer 1', what: 'Four heads each compute their own table of who looks at whom. All four are drawn here.', why: 'The only place where words exchange information.', shape: (T) => `4 heads \u00d7 ${T} \u00d7 ${T}` },
  { id: 'r0', name: 'Residual stream', what: 'The attention result is added to what was there before, not swapped for it.', why: 'Each layer writes a small edit onto a shared running record, which keeps gradients healthy.', shape: (T) => `${T} \u00d7 64` },
  { id: 'm0', name: 'Feed-forward, layer 1', what: 'Every token passes separately through the same small network. Flat blocks are ReLU units that stayed off.', why: 'Processes what attention gathered. Much of the stored knowledge lives in these weights.', shape: (T) => `${T} \u00d7 128 hidden units` },
  { id: 'o0', name: 'Output of layer 1', what: 'The running record after one full block.', why: 'The next block reads from here with fresh queries, so it can build on what layer 1 found.', shape: (T) => `${T} \u00d7 64` },
  { id: 'a1', name: 'Attention, layer 2', what: 'Four more heads, now looking at vectors already enriched with context.', why: 'Stacking layers lets one head use what an earlier head found.', shape: (T) => `4 heads \u00d7 ${T} \u00d7 ${T}` },
  { id: 'm1', name: 'Feed-forward, layer 2', what: 'The second per-token network.', why: 'Turns gathered context into evidence for particular next words.', shape: (T) => `${T} \u00d7 128 hidden units` },
  { id: 'o1', name: 'Final record', what: 'After the last block each row is a prediction in vector form.', why: 'Only the last row is needed to choose the next word.', shape: (T) => `${T} \u00d7 64` },
  { id: 'out', name: 'Next-word scores', what: 'The final vectors are compared with every word in the vocabulary.', why: 'Softmax turns these scores into probabilities.', shape: (T) => `${T} \u00d7 ${lm.file.vocab.length} words` },
]
export default function TransformerLab() {
  const [text, setText] = useState(PROMPTS[0].text), [ex, setEx] = useState(0.7), [sel, setSel] = useState('a0'), tr = useMemo(() => lm.run(lm.split(text)), [text]), P = PARTS.find((p) => p.id === sel)!, top = lm.next(tr)[0]
  return (
    <div className="lab">
      <div className="lab-stage flush"><Suspense fallback={<div className="scene" style={{ height: 640 }} />}><Exploded tr={tr} ex={ex} sel={sel} onSel={setSel} /></Suspense></div>
      <div className="lab-side"><div className="stack two">
        <Select label="Sentence" value={text} options={PROMPTS.map((p) => ({ value: p.text, label: p.text }))} onChange={setText} />
        <Slider label="Pull apart" min={0} max={1} value={ex} onChange={setEx} format={(v) => `${Math.round(v * 100)}%`} />
        <Select label="Component" value={sel} options={PARTS.map((p) => ({ value: p.id, label: p.name }))} onChange={setSel} />
        <div aria-live="polite"><p className="note"><b>{P.name}.</b> {P.what}</p><p className="note" style={{ marginTop: 10 }}>{P.why}</p><p className="small mono" style={{ marginTop: 10 }}>{P.shape(tr.tokens.length)}</p></div>
        <p className="small">Each block is one number this model computed for the sentence, and taller means larger. Blue is positive, orange is negative. Rows are words, back to front. It predicts "{top.word}" next ({(top.p * 100).toFixed(0)}%).</p>
      </div></div>
    </div>
  )
}
