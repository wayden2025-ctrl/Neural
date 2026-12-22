import { useId, useState, type CSSProperties, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'

export const fmt = (v: number, d = 2) => (Object.is(v, -0) || Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d).replace('-', '\u2212')

export function Slider({ label, value, min, max, step = 0.01, onChange, format = (v) => fmt(v), tip }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; format?: (v: number) => string; tip?: string
}) {
  const id = useId()
  return (
    <div className="field">
      <div className="field-top"><span><label htmlFor={id}>{label}</label>{tip && <Tip text={tip} />}</span><output htmlFor={id}>{format(value)}</output></div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={format(value)}
        style={{ '--p': `${((value - min) / (max - min)) * 100}%` } as CSSProperties} onChange={(e) => onChange(+e.target.value)} />
    </div>
  )
}
export function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const id = useId()
  return (
    <div className="field"><label className="field-label" htmlFor={id}>{label}</label>
      <select id={id} className="select" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )
}
export function Segmented<T extends string | number>({ label, value, options, onChange, showLabel }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; showLabel?: boolean }) {
  const el = (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>)}
    </div>
  )
  return showLabel ? <div className="field"><span className="field-label">{label}</span>{el}</div> : el
}
export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return <button type="button" className="toggle" role="switch" aria-checked={value} onClick={() => onChange(!value)}>{label}<i /></button>
}
export function Tip({ text }: { text: string }) {
  const id = useId()
  return <span className="tip"><button type="button" aria-label="What is this?" aria-describedby={id}>?</button><span role="tooltip" id={id}>{text}</span></span>
}
export function Disclosure({ title, children }: { title: string; children: ReactNode }) {
  const [open, set] = useState(false), id = useId()
  return (
    <div className="disc">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => set(!open)}>{title}<Icon name="plus" /></button>
      <AnimatePresence initial={false}>
        {open && <motion.div id={id} style={{ overflow: 'hidden' }} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0, transition: { duration: 0.16, ease: [0.23, 1, 0.32, 1] } }} transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}><div className="disc-in">{children}</div></motion.div>}
      </AnimatePresence>
    </div>
  )
}
const PATHS = {
  play: 'M5 3.2v9.6L12.8 8z', pause: 'M5 3v10M11 3v10', step: 'M4 3.2v9.6L10.6 8zM12.5 3v10', back: 'M12 3.2v9.6L5.4 8zM3.5 3v10', reset: 'M3 8a5 5 0 1 0 1.6-3.7M3 2.6v2.6h2.6',
  plus: 'M8 3v10M3 8h10', minus: 'M3 8h10', search: 'M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10zM10.6 10.6 14 14', menu: 'M2 5h12M2 11h12', close: 'M3.5 3.5l9 9M12.5 3.5l-9 9', home: 'M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10',
}
export function Icon({ name }: { name: keyof typeof PATHS }) {
  const solid = name === 'play'
  return <svg width="16" height="16" viewBox="0 0 16 16" fill={solid ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={PATHS[name]} /></svg>
}
export function PlayControls({ playing, onPlay, onStep, onBack, onReset, playLabel = 'Play', stepLabel = 'Step', disabled }: {
  playing: boolean; onPlay: () => void; onStep?: () => void; onBack?: () => void; onReset?: () => void; playLabel?: string; stepLabel?: string; disabled?: boolean
}) {
  return (
    <div className="row">
      <button type="button" className="btn primary" onClick={onPlay} disabled={disabled}><Icon name={playing ? 'pause' : 'play'} />{playing ? 'Pause' : playLabel}</button>
      {onBack && <button type="button" className="btn icon" onClick={onBack} aria-label="Step back"><Icon name="back" /></button>}
      {onStep && <button type="button" className="btn" onClick={onStep} disabled={disabled}><Icon name="step" />{stepLabel}</button>}
      {onReset && <button type="button" className="btn" onClick={onReset}><Icon name="reset" />Reset</button>}
    </div>
  )
}
export function Bars({ items }: { items: { label: string; value: number }[] }) {
  const m = Math.max(...items.map((i) => i.value))
  return (
    <div className="bars">{items.map((i) => (
      <div key={i.label} className={'bar' + (i.value === m ? ' best' : '')}><span>{i.label}</span><i style={{ transform: `scaleX(${Math.max(0.004, i.value)})` }} /><span>{(i.value * 100).toFixed(1)}%</span></div>
    ))}</div>
  )
}
