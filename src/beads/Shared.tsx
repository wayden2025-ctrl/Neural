import { useMemo } from 'react'
import { GROUPS } from '../content/concepts'
import { Bag, pack } from './bag'
import Beads, { type BeadsProps, type Deck } from './Beads'
import * as I from './ideas'
import { LOOKS } from './looks'
export const MAKE: Record<string, (b: Bag) => void> = { path: I.path, ring: I.ring, bowl: I.bowl, blame: I.blame, slide: I.slide, words: I.words, floors: I.floors, wave: I.wave, tiles: I.tiles, wall: I.wall, sheets: I.sheets, maze: I.maze, map: I.map(), ...Object.fromEntries(GROUPS.map((g) => [g, I.map(g)])) }
export default function Ideas({ ids = [], ...p }: BeadsProps) {
  const key = ids.join(' '), deck = useMemo((): Deck => { const l = key.split(' '); return { plates: l.map((id) => LOOKS[id]), build: (i) => { const b = new Bag(); MAKE[l[i]](b); return pack(b, i + 1) } } }, [key])
  return <Beads key={key} deck={deck} {...p} />
}
