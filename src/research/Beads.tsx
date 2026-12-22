import Field, { type BeadsProps, type Deck } from '../beads/Beads'
import { build, ORDER } from './shapes'
import { PLATES } from './plates'
const deck: Deck = { plates: ORDER.map((id) => PLATES[id]), build }
export default function Beads(p: BeadsProps) { return <Field deck={deck} {...p} /> }
