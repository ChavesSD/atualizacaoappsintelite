import { describe, expect, it } from 'vitest'
import { CHORDS, stepAt } from './music'

describe('música de fundo (padrão determinístico)', () => {
  it('cada acorde dura 16 colcheias e a progressão repete', () => {
    expect(stepAt(0).chord).toBe(0)
    expect(stepAt(15).chord).toBe(0)
    expect(stepAt(16).chord).toBe(1)
    expect(stepAt(16 * CHORDS.length).chord).toBe(0)
  })
  it('toca pad no início do acorde e baixo na fundamental', () => {
    const s = stepAt(16)
    expect(s.pad).toEqual(CHORDS[1].tones)
    expect(s.bass).toBe(CHORDS[1].root)
  })
  it('tem chocalho nos tempos fracos e notas dentro de uma faixa audível', () => {
    expect(stepAt(1).shaker).toBe(true)
    expect(stepAt(2).shaker).toBeUndefined()
    for (let n = 0; n < 128; n++) {
      const a = stepAt(n).arp
      if (a !== undefined) { expect(a).toBeGreaterThanOrEqual(60); expect(a).toBeLessThanOrEqual(100) }
    }
  })
})
