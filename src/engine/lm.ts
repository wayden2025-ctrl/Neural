import file from '../models/transformer.json'
import { Transformer } from './transformer'
export const lm = new Transformer(file)
export const PROMPTS: { text: string; look: string; layer: number; head: number }[] = [
  { text: 'mary has a red ball and a blue hat . the hat is', look: 'Two objects, two colors. To answer, the model must find which color belongs to the hat.', layer: 1, head: 0 },
  { text: 'the keys near the cat', look: 'The verb must agree with "keys", not with the closer word "cat". Layer 1, head 1 goes straight to "keys".', layer: 0, head: 0 },
  { text: 'when mary and john went to the park , john gave a cup to', look: 'John is already the giver, so the model must find the other name. Layer 2, head 2 leans toward "mary".', layer: 1, head: 1 },
  { text: 'the queen said that', look: 'The next word depends on who is speaking. Layer 1, head 3 puts most of its attention on "queen".', layer: 0, head: 2 },
  { text: 'the capital of japan is', look: 'A fact stored in the weights, triggered by one word. Layer 1, head 4 picks out "japan".', layer: 0, head: 3 },
  { text: 'the dogs slept because', look: 'One dog or many? The pronoun has to match.', layer: 0, head: 0 },
]
