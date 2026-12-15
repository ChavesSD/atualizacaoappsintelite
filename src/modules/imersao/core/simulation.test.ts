import { describe, expect, it } from 'vitest'
import { Simulation } from './simulation'
import { computeMetrics, eventsToCsv } from './reports'

function clock() {
  let t = 1_000_000
  return { now: () => t, tick: (ms: number) => { t += ms } }
}

describe('Simulation', () => {
  it('impede consulta antes da recepção', () => {
    const s = new Simulation(undefined, clock().now)
    s.arrive()
    s.issueTicket('medico')
    expect(() => s.startConsultation()).toThrow()
    expect(() => s.completeReception({ nome: 'a', telefone: 'b' })).toThrow()
  })

  it('jornada com exame e métricas derivadas dos eventos', () => {
    const c = clock()
    const s = new Simulation(undefined, c.now)
    s.arrive(); c.tick(60_000)
    const t = s.issueTicket('medico')
    expect(t.code).toMatch(/^A\d+$/)
    c.tick(120_000); s.call('recepcao'); s.startReception()
    c.tick(60_000); s.completeReception({ nome: 'Fulano', telefone: '000' })
    c.tick(60_000); s.call('consultorio2'); s.startConsultation()
    c.tick(300_000); s.decide('exam', 'coleta')
    c.tick(60_000); s.call('coleta'); s.startExam('coleta')
    c.tick(120_000); s.completeExam('coleta')
    s.decide('finish'); s.depart()
    const m = computeMetrics(s.events)
    expect(m.ticketsIssued).toBe(1)
    expect(m.referrals).toBe(1)
    expect(m.waitReceptionMs).toBe(120_000)
    expect(m.pending).toBe(0)
    expect(m.bySector.coleta).toBe(1)
    expect(eventsToCsv(s.events).split('\n').length).toBe(s.events.length + 1)
  })
})
