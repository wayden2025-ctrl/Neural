import { lm, PROMPTS } from '../engine/lm'

/** What the small language model really does with a sentence: its words, where each one looks, and its guess for the next. */
export function read(text: string) {
  const t = lm.run(lm.split(text)), last = t.logits.at(-1)!; let best = 0; last.forEach((v, i) => { if (v > last[best]) best = i })
  const words = t.tokens.slice(1)
  // The strongest look any head gives, for each pair of words. The model's own start marker is left out.
  return { words, guess: [...lm.index].find(([, i]) => i === best)![0], look: words.map((_, i) => words.map((_, j) => Math.max(...t.layers.flatMap((l) => l.heads.map((h) => h.weights[i + 1][j + 1] ?? 0))))) }
}
export const TALK = read(PROMPTS[0].text)
export const ROWS = 4, COLS = 15
export interface Place { r: number; c: number; w: string }
/** Fits words onto the board, line by line. The guess comes last. */
export function lay(words: string[]): Place[] { const out: Place[] = []; let r = 0, c = 0; for (const w of words) { if (c && c + w.length > COLS) { r++; c = 0 } out.push({ r, c, w }); c += w.length + 1 } return out }
/** The sentences the board types by itself on the last slide. */
export const SAID = PROMPTS.map((p) => { const t = read(p.text); return lay([...t.words, t.guess]) }).filter((p) => p.every((w) => w.r < ROWS))
