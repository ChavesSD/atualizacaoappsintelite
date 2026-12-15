import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useGame } from './store'

describe('pausa', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('a chamada agendada espera enquanto pausado e acontece ao continuar', () => {
    const g = () => useGame.getState()
    g().start(); g().closeTutorial()
    g().issueTicket('medico'); g().takeTicket(); g().sit()
    g().openModal('pause')
    vi.advanceTimersByTime(20000)
    expect(g().calling).toBeNull()
    expect(g().calls.length).toBe(0)
    g().openModal(null)
    vi.advanceTimersByTime(500)
    expect(g().calling).toBe('recepcao')
  })

  it('reiniciar a jornada limpa os registros', () => {
    const g = () => useGame.getState()
    g().start(); g().closeTutorial(); g().issueTicket('medico'); g().takeTicket(); g().sit()
    expect(g().events.length).toBeGreaterThan(1)
    g().start()
    expect(g().events.length).toBe(1)
    expect(g().ticket).toBeUndefined()
  })

  it('abre os créditos', () => {
    useGame.getState().showCredits()
    expect(useGame.getState().screen).toBe('credits')
  })
})
