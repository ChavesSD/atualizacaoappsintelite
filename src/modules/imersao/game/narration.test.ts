import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { playText, stopNarration, useNarration } from './narration'

describe('narração', () => {
  beforeEach(() => { vi.useFakeTimers(); useNarration.setState({ muted: true }) })
  afterEach(() => { stopNarration(); vi.useRealTimers() })

  it('sem áudio disponível, as legendas avançam frase a frase e terminam', async () => {
    const p = playText('t', ['Primeira frase.', 'Segunda frase.'])
    await vi.advanceTimersByTimeAsync(10)
    expect(useNarration.getState().current?.index).toBe(0)
    await vi.advanceTimersByTimeAsync(3000)
    expect(useNarration.getState().current?.index).toBe(1)
    await vi.advanceTimersByTimeAsync(10000)
    await p
    expect(useNarration.getState().current).toBeNull()
  })

  it('pular interrompe a fala', async () => {
    void playText('t', ['Uma.', 'Duas.'])
    await vi.advanceTimersByTimeAsync(10)
    stopNarration()
    expect(useNarration.getState().current).toBeNull()
  })
})
