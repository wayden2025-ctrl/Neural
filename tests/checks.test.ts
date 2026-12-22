import { describe, expect, it } from 'vitest'
import { CHECKS } from '../src/content/checks'
import { LESSONS } from '../src/content/lessons'

describe('before and after questions', () => {
  it('every lesson has two, each with a real answer, none repeated from its quiz', () => {
    for (const l of LESSONS) {
      expect(CHECKS[l.id], l.id).toHaveLength(2)
      for (const c of CHECKS[l.id]) {
        expect(c.options[c.answer]).toBeTruthy()
        expect([l.predict, ...l.quiz].map((q) => q.q)).not.toContain(c.q)
      }
    }
  })
})
