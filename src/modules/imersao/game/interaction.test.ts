import { describe, expect, it } from 'vitest'
import { useGame } from './store'
import { interact } from './interaction'

describe('tutorial e interação', () => {
  it('abre o tutorial ao iniciar e fecha ao entender; não deixa interagir enquanto aberto', () => {
    const g = () => useGame.getState()
    g().start()
    expect(g().modal).toBe('tutorial')
    g().setNearby('totem')
    interact()
    expect(g().modal).toBe('tutorial')
    g().closeTutorial()
    expect(g().modal).toBeNull()
    interact()
    expect(g().modal).toBe('totem')
  })

  it('recepção só atende depois da chamada', () => {
    const g = () => useGame.getState()
    g().start(); g().closeTutorial()
    g().setNearby('reception')
    interact()
    expect(g().modal).toBeNull()
    expect(g().toast).toContain('totem')
  })
})
