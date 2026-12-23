export interface Table { w: number; h: number }
export interface Pose { x: number; y: number; s: number; r: number; z: number; /** 0 when open at the front, 1 when in the deck. */ tucked: number; w: number; h: number }

const smooth = (t: number) => t * t * t * (t * (6 * t - 15) + 10)
/** Turns scroll distance into card number, resting on each card before moving on. */
export function step(v: number) { const k = Math.floor(v); return k + smooth(Math.max(0, Math.min(1, (v - k - 0.18) / 0.64))) }

/** Where a card lies. `d` is how many cards it is ahead of the front one: 0 is open, 1 is next, below 0 has been seen. */
export function pose(d: number, n: number, t: Table): Pose {
  const W = t.w || 1200, H = t.h || 600, wide = W >= 900, last = n - 2
  const w = wide ? Math.min(1040, W * 0.69) : W - 28, h = wide ? Math.min(660, H - 8) : H * 0.8
  const s = wide ? Math.min(0.3, (W - w - 90) / w) : 0.22, pad = wide ? Math.max(24, (W - 1400) / 2) : 14
  const C = { x: wide ? -W / 2 + pad + w / 2 : 0, y: wide ? 0 : -H / 2 + h / 2, s: 1, r: 0 }
  const slot = (k: number) => { const m = k - last / 2
    return wide ? { x: W / 2 - pad - (w * s) / 2 - Math.abs(m) * 7, y: -H / 2 + (h * s) / 2 + 8 + k * ((H - h * s - 16) / Math.max(1, last)), s, r: m * 3.2 }
      : { x: m * ((W - w * s - 28) / Math.max(1, last)), y: H / 2 - (h * s) / 2 - 4 + Math.abs(m) * 5, s, r: m * 5 } }
  const mix = (a: typeof C, b: typeof C, k: number) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, s: a.s + (b.s - a.s) * k, r: a.r + (b.r - a.r) * k })
  if (d <= -1) d += n
  if (d >= 1) { const k = Math.min(last, d - 1), a = Math.floor(k), b = Math.min(last, a + 1); return { ...mix(slot(a), slot(b), k - a), z: Math.round(k) + 1, tucked: 1, w, h } }
  if (d > 0) { const up = Math.sin(Math.PI * d), q = mix(C, slot(0), d); return { ...q, y: q.y + up * H * 0.04, r: q.r - up * 5, z: 21, tucked: d, w, h } }
  const u = Math.abs(d), out = Math.sin(Math.PI * u), q = mix(C, slot(last), u)
  return { ...q, x: q.x - (wide ? out * 40 : 0), y: q.y + out * H * 0.22, r: q.r - out * 9, z: u < 0.55 ? 20 : last + 1, tucked: u, w, h }
}
