import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { lm, PROMPTS } from '../engine/lm'
import { trainBpe } from '../engine/bpe'
import type { TfTrace } from '../engine/transformer'
import { Bars, Segmented, Slider, Tip, fmt } from '../ui/controls'
import { C, paint, seq, signedRgb } from '../ui/draw'
import { webgl } from '../ui/hooks'

const Attention3D = lazy(() => import('../three/Attention3D'))
type Tab = 'tokens' | 'embed' | 'attention' | 'next'
export default function AttentionLab({ initial = 'attention' }: { initial?: Tab }) {
  const [text, setText] = useState(PROMPTS[0].text), [tab, setTab] = useState<Tab>(initial), [layer, setLayer] = useState(PROMPTS[0].layer), [head, setHead] = useState(PROMPTS[0].head), [temp, setTemp] = useState(1)
  const words = useMemo(() => lm.split(text), [text]), tr = useMemo(() => lm.run(words), [words]), [q, setQ] = useState(13)
  const row = Math.min(q, tr.tokens.length - 1), prompt = PROMPTS.find((p) => p.text === text)
  useEffect(() => setQ(tr.tokens.length - 1), [tr.tokens.length])
  const next = lm.next(tr, temp), full = words.length >= lm.file.context - 1
  return (
    <div className="lab">
      <div className="lab-bar"><Segmented<Tab> label="Stage" value={tab} onChange={setTab} options={[{ value: 'tokens', label: 'Tokens' }, { value: 'embed', label: 'Embeddings' }, { value: 'attention', label: 'Attention' }, { value: 'next', label: 'Next word' }]} /></div>
      <div className="lab-stage">
        <div className="field"><label className="field-label" htmlFor="tf-in">Your sentence</label><input id="tf-in" className="text-in" value={text} maxLength={160} spellCheck={false} autoComplete="off" onChange={(e) => setText(e.target.value)} /></div>
        <div className="tokens">{tr.tokens.map((t, i) => <button key={i} type="button" className={'token' + (i === row && tab !== 'tokens' ? ' on' : '') + (tr.known[i] ? '' : ' unk')} title={tr.known[i] ? undefined : 'Not in this model\u2019s vocabulary'} onClick={() => setQ(i)} style={tab === 'attention' ? { background: seq(tr.layers[layer].heads[head].weights[row][i] * 0.6) } : undefined}>{t}</button>)}</div>
        {tr.known.includes(false) && <p className="small">Dashed words are outside this model's {lm.file.vocab.length}-token vocabulary, so it sees them as one shared &lt;unk&gt; token.</p>}
        {tab === 'tokens' && <Tokens text={text} tr={tr} />}
        {tab === 'embed' && <Embeddings tr={tr} row={row} onPick={(w) => { const i = tr.tokens.indexOf(w); if (i >= 0) setQ(i) }} />}
        {tab === 'attention' && <Attention tr={tr} layer={layer} head={head} row={row} onRow={setQ} />}
        {tab === 'next' && <div className="stack"><div className="pane-title">What comes next?</div><Bars items={next.slice(0, 8).map((n) => ({ label: n.word, value: n.p }))} />
          <div className="row"><button className="btn primary" disabled={full} onClick={() => setText([...words, next[0].word].join(' '))}>Append "{next[0].word}"</button><button className="btn" disabled={full} onClick={() => { let r = Math.random(); const pick = next.find((n) => (r -= n.p) < 0) ?? next[0]; setText([...words, pick.word].join(' ')) }}>Sample a word</button></div>
          {full && <p className="small">The {lm.file.context}-token context window is full. Shorten the sentence to continue.</p>}</div>}
      </div>
      <div className="lab-side"><div className="stack two">
        <div className="field"><span className="field-label">Sentences to try</span><div className="stack" style={{ gap: 6 }}>{PROMPTS.map((p) => <button key={p.text} className="chip" style={{ textAlign: 'left' }} onClick={() => { setText(p.text); setLayer(p.layer); setHead(p.head) }}>{p.text}</button>)}</div></div>
        {prompt && <p className="note">{prompt.look}</p>}
        {tab === 'attention' && text === PROMPTS[0].text && <div className="field"><span className="field-label">Follow the two steps</span><div className="row"><button className="btn" onClick={() => { setLayer(0); setHead(3); setQ(9) }}>1. Bind</button><button className="btn" onClick={() => { setLayer(1); setHead(0); setQ(13) }}>2. Look up</button></div><p className="small">{layer === 0 && head === 3 && row === 9 ? 'In layer 1, the first "hat" looks one word back and picks up "blue". Its vector now means a blue hat.' : layer === 1 && head === 0 && row === 13 ? 'In layer 2, the last word looks back at that same "hat" and collects the color stored there.' : 'This behavior was learned, not programmed.'}</p></div>}
        {tab === 'attention' && <><Segmented showLabel label="Layer" value={layer} onChange={setLayer} options={[0, 1].map((v) => ({ value: v, label: String(v + 1) }))} /><Segmented showLabel label="Head" value={head} onChange={setHead} options={[0, 1, 2, 3].map((v) => ({ value: v, label: String(v + 1) }))} /></>}
        {tab === 'next' && <Slider label="Temperature" min={0.2} max={3} step={0.05} value={temp} onChange={setTemp} tip="Divides the scores before softmax. Low values sharpen the choice, high values flatten it." />}
        <p className="small">This is a real {lm.file.layers}-layer transformer with {lm.file.params.toLocaleString('en-US')} parameters, trained for this lesson on a small made-up grammar. It runs in your browser. Outside that grammar it guesses badly, so treat it as a microscope, not a chatbot.</p>
      </div></div>
    </div>
  )
}
function Tokens({ text, tr }: { text: string; tr: TfTrace }) {
  const [m, setM] = useState(6), r = useMemo(() => trainBpe(text, m), [text, m]), max = useMemo(() => trainBpe(text, 200).merges.length, [text])
  return <div className="cols">
    <div><div className="pane-title">Words to ids</div><table className="table"><thead><tr><th>Position</th><th>Token</th><th>Id</th></tr></thead><tbody>{tr.tokens.map((t, i) => <tr key={i}><td>{i}</td><td>{t}</td><td>{tr.ids[i]}</td></tr>)}</tbody></table><p className="small" style={{ marginTop: 12 }}>This small model uses whole words. The network never sees letters, only the id.</p></div>
    <div><div className="pane-title"><span>How larger models split text<Tip text="Byte-pair encoding: repeatedly merge the most frequent neighboring pair. Here it learns from your sentence alone." /></span></div>
      <Slider label="Merges" min={0} max={Math.max(1, max)} step={1} value={Math.min(m, max)} onChange={setM} format={(v) => `${v} of ${max}`} />
      <div className="tokens" style={{ margin: '14px 0' }}>{r.words.flatMap((w, i) => w.map((t, j) => <span key={`${i}-${j}`} className="token" style={{ background: t.replace('_', '').length > 1 ? seq(0.12) : undefined }}>{t}</span>))}</div>
      <ol className="small mono">{r.merges.slice(-5).map((g, i) => <li key={i}>{g.a} + {g.b} = {g.a + g.b} <span className="muted">({g.count} times)</span></li>)}</ol>
      {max === 0 && <p className="small">No pair of letters repeats yet. Type a longer sentence.</p>}</div>
  </div>
}
/** First two principal components of the learned word embeddings, by power iteration. */
const pca = (() => {
  let memo: { w: string; x: number; y: number }[] | null = null
  return () => {
    if (memo) return memo
    const V = lm.file.vocab.map((w, i) => ({ w, v: lm.row('tok.weight', i) })).slice(3).filter((t) => /[a-z]/.test(t.w)), D = lm.file.dim
    const mean = Array.from({ length: D }, (_, d) => V.reduce((s, t) => s + t.v[d], 0) / V.length), X = V.map((t) => Array.from(t.v, (a, d) => a - mean[d])), comps: number[][] = []
    for (let c = 0; c < 2; c++) {
      let u = Array.from({ length: D }, (_, i) => Math.sin(i * 1.7 + c + 1))
      for (let k = 0; k < 80; k++) {
        const n = new Array(D).fill(0)
        for (const x of X) { const s = x.reduce((a, b, i) => a + b * u[i], 0); x.forEach((b, i) => { n[i] += s * b }) }
        for (const p of comps) { const s = n.reduce((a, b, i) => a + b * p[i], 0); p.forEach((b, i) => { n[i] -= s * b }) }
        const L = Math.hypot(...n); u = n.map((a) => a / L)
      }
      comps.push(u)
    }
    const pts = V.map((t, i) => ({ w: t.w, x: X[i].reduce((a, b, k) => a + b * comps[0][k], 0), y: X[i].reduce((a, b, k) => a + b * comps[1][k], 0) })), m = Math.max(...pts.flatMap((p) => [Math.abs(p.x), Math.abs(p.y)]))
    return (memo = pts.map((p) => ({ w: p.w, x: p.x / m, y: p.y / m })))
  }
})()
function Embeddings({ tr, row, onPick }: { tr: TfTrace; row: number; onPick: (w: string) => void }) {
  const pts = pca(), t = tr.tokens[row], cv = useRef<HTMLCanvasElement>(null), D = lm.file.dim
  useEffect(() => { const e = tr.tokenEmb[row], p = tr.posEmb[row], m = 0.5; paint(cv.current!, D, 3, (i) => signedRgb([e[i % D], p[i % D], e[i % D] + p[i % D]][Math.floor(i / D)] / m)) }, [tr, row, D])
  const near = useMemo(() => {
    const id = tr.ids[row], a = lm.row('tok.weight', id), cos = (b: Float32Array) => a.reduce((s, v, i) => s + v * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b))
    return lm.file.vocab.map((w, i) => ({ w, i, c: cos(lm.row('tok.weight', i)) })).filter((x) => x.i > 2 && x.i !== id).sort((x, y) => y.c - x.c).slice(0, 5)
  }, [tr, row])
  return <div className="stack">
    <div><div className="pane-title">Vector for "{t}": {D} learned numbers</div><canvas ref={cv} style={{ width: '100%', height: 72, imageRendering: 'pixelated', border: `1px solid ${C.line}` }} role="img" aria-label="Heat strip of token, position and combined embedding" /><p className="small" style={{ marginTop: 6 }}>Rows: the word, its position, and their sum. The sum is what enters the first layer.</p></div>
    <div className="cols" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))' }}>
      <div style={{ gridColumn: 'span 1' }}><div className="pane-title"><span>Every word, flattened to two dimensions<Tip text="The first two principal components. Most of the structure lives in the other 62 dimensions, so nearby here is only a hint." /></span></div>
        <svg viewBox="-112 -112 224 224" width="100%" style={{ border: `1px solid ${C.line}`, borderRadius: 6 }} role="img" aria-label="Scatter plot of word embeddings">
          {pts.map((p) => { const inS = tr.tokens.includes(p.w), on = p.w === t, nb = near.some((n) => n.w === p.w); return <g key={p.w} className={inS ? 'hit' : ''} onClick={() => onPick(p.w)}><title>{p.w}</title><circle cx={p.x * 95} cy={-p.y * 95} r={on ? 3.6 : inS ? 2.8 : 1.8} fill={on ? C.accent : inS ? C.blue : nb ? C.text2 : '#C4C9D2'} />{(inS || nb) && <text x={p.x * 95 + 5} y={-p.y * 95 + 3} fontSize="8" fontWeight={on ? 600 : 400} fill={nb && !inS ? '#626873' : C.text}>{p.w}</text>}</g> })}
        </svg></div>
      <div><div className="pane-title">Closest words to "{t}"</div><table className="table"><thead><tr><th>Word</th><th>Cosine similarity</th></tr></thead><tbody>{near.map((x) => <tr key={x.w}><td>{x.w}</td><td>{fmt(x.c)}</td></tr>)}</tbody></table><p className="small" style={{ marginTop: 10 }}>Nobody told the model which words are alike. Words used in similar ways ended up with similar vectors.</p></div>
    </div>
  </div>
}
function Attention({ tr, layer, head, row, onRow }: { tr: TfTrace; layer: number; head: number; row: number; onRow: (i: number) => void }) {
  const h = tr.layers[layer].heads[head], T = tr.tokens.length, [hov, setHov] = useState<[number, number] | null>(null), cell = 26, left = 74, top = 66
  const cur = hov ?? [row, h.weights[row].indexOf(Math.max(...h.weights[row]))]
  return <div className="stack">
    {webgl && <div><Suspense fallback={<div className="scene" style={{ height: 420 }} />}><Attention3D tr={tr} head={layer * 4 + head} row={row} /></Suspense><p className="small" style={{ marginTop: 10 }}>The bright arcs show what "{tr.tokens[row]}" looks at. Thicker means more attention. Pick another word above.</p></div>}
    <div className="cols" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))' }}>
      <div><div className="pane-title">Attention heatmap</div>
        <svg viewBox={`0 0 ${left + T * cell + 4} ${top + T * cell + 4}`} width="100%" style={{ maxWidth: Math.max(330, (left + T * cell) * 1.25) }} onPointerLeave={() => setHov(null)} role="img" aria-label="Rows are the word asking, columns are the word being looked at">
          {tr.tokens.map((t, i) => <g key={i}><text x={left - 7} y={top + i * cell + cell / 2 + 4} textAnchor="end" fontSize="11.5" fontWeight={i === row ? 600 : 400} fill={i === row ? '#4F47C4' : C.text}>{t}</text><text transform={`translate(${left + i * cell + cell / 2 + 4} ${top - 7}) rotate(-55)`} fontSize="11.5" fill={C.text}>{t}</text></g>)}
          {h.weights.map((r, i) => r.map((w, j) => j <= i ? <rect key={`${i}-${j}`} x={left + j * cell} y={top + i * cell} width={cell - 1} height={cell - 1} fill={seq(w)} stroke={cur[0] === i && cur[1] === j ? C.text : C.line} strokeWidth={cur[0] === i && cur[1] === j ? 1.6 : 0.6} className="hit" onPointerEnter={() => setHov([i, j])} onClick={() => onRow(i)} /> : null))}
        </svg></div>
      <div><div className="pane-title">How "{tr.tokens[row]}" divides its attention</div>
        <div className="scroll-x"><table className="table"><thead><tr><th>Looks at</th><th>Score</th><th>After softmax</th></tr></thead><tbody>{h.weights[row].slice(0, row + 1).map((w, j) => <tr key={j}><td>{tr.tokens[j]}</td><td>{fmt(h.scores[row][j])}</td><td><span style={{ display: 'inline-block', height: 8, width: `${w * 70}px`, background: C.accent, borderRadius: 2, marginRight: 8 }} />{(w * 100).toFixed(0)}%</td></tr>)}</tbody></table></div></div>
    </div>
    <p className="note" aria-live="off">"{tr.tokens[cur[0]]}" gives {(h.weights[cur[0]][cur[1]] * 100).toFixed(0)}% of this head's attention to "{tr.tokens[cur[1]]}". The empty upper half is the causal mask: no word may look ahead.</p>
  </div>
}
