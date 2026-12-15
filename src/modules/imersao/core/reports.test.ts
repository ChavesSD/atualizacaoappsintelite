import { describe, expect, it } from 'vitest'
import { Simulation } from './simulation'
import { eventsPerMinute, insights, stageDurations } from './reports'

describe('relatórios derivados de eventos', () => {
  it('calcula etapas e gargalo', () => {
    let t = 0
    const s = new Simulation(undefined, () => t)
    s.arrive(); t += 1000
    s.issueTicket('medico'); t += 30_000
    s.call('recepcao'); s.startReception(); t += 20_000
    s.completeReception({ nome: 'a', telefone: 'b' }); t += 90_000
    s.call('consultorio2'); s.startConsultation(); t += 60_000
    s.completeConsultation(); s.decide('exam', 'coleta'); t += 10_000
    s.call('coleta'); s.startExam('coleta'); t += 40_000
    s.completeExam('coleta')
    const st = Object.fromEntries(stageDurations(s.events).map(x => [x.key, x.ms]))
    expect(st.espRec).toBe(30_000)
    expect(st.espMed).toBe(90_000)
    expect(st.espEx).toBe(10_000)
    expect(st.ex).toBe(40_000)
    expect(insights(s.events)[0]).toContain('espera pelo médico')
    expect(eventsPerMinute(s.events).reduce((a, b) => a + b.eventos, 0)).toBe(s.events.length)
  })
})
