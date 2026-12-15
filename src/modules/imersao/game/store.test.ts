import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useGame } from './store'

describe('fluxo totem → painel → recepção → consultório', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('chamadas são eventos reais e encadeiam as etapas', () => {
    const g = () => useGame.getState()
    g().start()
    g().issueTicket('medico'); g().takeTicket(); g().sit()
    expect(g().ticket?.code).toMatch(/^A/)
    expect(g().calling).toBeNull()

    vi.advanceTimersByTime(g().sim.config.callDelayMs + 14010)
    expect(g().calling).toBe('recepcao')
    // antes da senha do jogador, os guichês 1 e 2 chamam as senhas à frente
    expect(g().calls.map(c => `${c.ticketCode}@${c.sectorId}`)).toEqual(['A1@recepcao', 'A2@recepcao2', `${g().ticket!.code}@recepcao`])
    expect(g().calls.at(-1)?.sectorId).toBe('recepcao')
    expect(g().objective).toContain('RECEPÇÃO')

    g().completeReception({ nome: 'Fulano', telefone: '11999990000' })
    expect(g().calling).toBeNull()
    expect(g().sim.status).toBe('waiting_doctor')

    vi.advanceTimersByTime(g().sim.config.callDelayMs + 10)
    expect(g().calling).toBe('consultorio2')
    // a primeira chamada (recepção) não tem nome; a segunda diz o nome informado na recepção
    expect(g().calls.find(c => c.sectorId === 'recepcao' && c.ticketCode === g().ticket!.code)?.name).toBeUndefined()
    expect(g().calls.at(-1)?.name).toBe('Fulano')
    const types = g().events.map(e => e.type)
    expect(types).toEqual(expect.arrayContaining(['ticket_called', 'reception_started', 'reception_completed', 'doctor_called']))
  })
})

describe('consulta, exames e saída', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })
  const g = () => useGame.getState()
  const toDoctor = () => {
    g().start(); g().issueTicket('preferencial'); g().takeTicket(); g().sit()
    vi.advanceTimersByTime(20000)
    g().completeReception({ nome: 'A', telefone: '11999990000' })
    vi.advanceTimersByTime(5000)
    g().startConsultation()
  }

  it('exame → procedimento → volta ao médico → alta → saída', () => {
    toDoctor()
    expect(g().sim.status).toBe('in_consultation')
    g().decide('exam')
    expect(g().sim.status).toBe('waiting_exam')
    vi.advanceTimersByTime(5000)
    expect(g().calling).toBe('coleta')
    g().doExam()
    vi.advanceTimersByTime(4000)
    expect(g().sim.status).toBe('in_consultation')
    g().decide('referral')
    vi.advanceTimersByTime(5000)
    expect(g().calling).toBe('complementar')
    g().doExam(); vi.advanceTimersByTime(4000)
    g().decide('finish')
    expect(g().sim.status).toBe('discharged')
    g().depart()
    expect(g().screen).toBe('end')
    const t = g().events.map(e => e.type)
    expect(t.filter(x => x === 'exam_completed').length).toBe(2)
    expect(t.at(-1)).toBe('patient_departed')
  })

  it('alta direta', () => {
    toDoctor(); g().decide('finish'); g().depart()
    expect(g().events.some(e => e.type === 'exam_requested')).toBe(false)
  })
})

describe('seleção de personagem', () => {
  it('persiste a escolha ao iniciar a jornada e ao reiniciar', () => {
    const g = () => useGame.getState()
    g().goSelect()
    expect(g().screen).toBe('select')
    g().selectCharacter('idosa')
    g().start()
    expect(g().screen).toBe('play')
    expect(g().characterId).toBe('idosa')
    g().reset()
    expect(g().characterId).toBe('idosa')
  })
})

describe('sentar e aguardar', () => {
  it('a senha só é chamada depois que o jogador senta e aguarda', () => {
    vi.useFakeTimers()
    const g = () => useGame.getState()
    g().start(); g().closeTutorial()
    g().issueTicket('medico'); g().takeTicket()
    vi.advanceTimersByTime(20000)
    expect(g().calls.length).toBe(0)
    expect(g().pendingCall).toBe('recepcao')
    g().sit()
    vi.advanceTimersByTime(g().sim.config.callDelayMs + 14010)
    expect(g().calling).toBe('recepcao')
    vi.useRealTimers()
  })

  it('não deixa sentar sem pegar a senha', () => {
    const g = () => useGame.getState()
    g().start(); g().closeTutorial()
    g().sit()
    expect(g().seated).toBe(false)
  })
})
