import { defaultConfig, type ExperienceConfig } from './config'
import { canApply, nextStatus } from './journey'
import type { CallRecord, EventType, JourneyStatus, SimEvent, Ticket } from './types'

export type Decision = 'finish' | 'exam' | 'referral'

/**
 * Núcleo da simulação (TypeScript puro, sem React/Three).
 * Dados 100% fictícios. Painel e relatórios derivam de `events`.
 */
export class Simulation {
  events: SimEvent[] = []
  tickets: Ticket[] = []
  calls: CallRecord[] = []
  status: JourneyStatus | null = null
  patientId = 'P-DEMO-001'
  private counters: Record<string, number> = {}
  private nextId = 1

  config: ExperienceConfig
  now: () => number

  constructor(config: ExperienceConfig = defaultConfig, now: () => number = Date.now) {
    this.config = config
    this.now = now
  }

  private emit(type: EventType, extra: Partial<SimEvent> = {}): SimEvent {
    const status = nextStatus(type, this.status)
    const ev: SimEvent = { id: this.nextId++, type, patientId: this.patientId, at: this.now(), status, ...extra }
    this.events.push(ev)
    this.status = status
    return ev
  }

  can(type: EventType) { return canApply(type, this.status) }

  get activeTicket(): Ticket | undefined { return this.tickets.filter(t => !t.done).at(-1) }

  arrive() { return this.emit('patient_arrived') }

  /** Totem: gera a senha da categoria escolhida e vincula ao paciente. */
  issueTicket(categoryId: string): Ticket {
    const cat = this.config.categories.find(c => c.id === categoryId)
    if (!cat) throw new Error(`Categoria desconhecida: ${categoryId}`)
    this.emit('ticket_requested', { meta: { category: categoryId } })
    this.counters[categoryId] = (this.counters[categoryId] ?? 0) + 1
    const seq = this.counters[categoryId] + this.config.demoQueueAhead
    const code = `${cat.letter}${seq}`
    const ticket: Ticket = { code, seq, categoryId, issuedAt: this.now(), patientId: this.patientId, sectorId: 'recepcao' }
    this.tickets.push(ticket)
    this.emit('ticket_issued', { ticketCode: code })
    return ticket
  }

  /** Chamada no painel: evento real que respeita o estado atual da jornada. */
  call(sectorId: string): CallRecord {
    const t = this.activeTicket
    if (!t) throw new Error('Sem senha ativa')
    const sector = this.config.sectors.find(s => s.id === sectorId)
    if (!sector) throw new Error(`Setor desconhecido: ${sectorId}`)
    const type: EventType = sector.kind === 'exam' || sector.kind === 'service' ? 'exam_called'
      : sector.kind === 'doctor' ? 'doctor_called' : 'ticket_called'
    this.emit(type, { ticketCode: t.code, sector: sectorId })
    t.sectorId = sectorId
    t.calledAt = this.now()
    const rec = { ticketCode: t.code, sectorId, at: this.now() }
    this.calls.push(rec)
    return rec
  }

  startReception() { return this.emit('reception_started', { ticketCode: this.activeTicket?.code, sector: 'recepcao' }) }
  completeReception(form: { nome: string; telefone: string }) {
    return this.emit('reception_completed', { ticketCode: this.activeTicket?.code, sector: 'recepcao', meta: { nome: form.nome, telefone: form.telefone } })
  }
  startConsultation(sectorId = 'consultorio2') {
    return this.emit('consultation_started', { ticketCode: this.activeTicket?.code, sector: sectorId })
  }

  /** Decisão do médico: altera de fato o fluxo (alta, exame ou outro atendimento). */
  decide(d: Decision, targetSectorId?: string) {
    const code = this.activeTicket?.code
    if (d === 'finish') return this.emit('patient_discharged', { ticketCode: code })
    const target = targetSectorId ?? (d === 'exam' ? 'coleta' : 'complementar')
    const ev = this.emit(d === 'exam' ? 'exam_requested' : 'referral_requested', { ticketCode: code, sector: target })
    const t = this.activeTicket
    if (t) t.sectorId = target
    return ev
  }

  /** Médico encerra a consulta (antes da decisão). */
  completeConsultation() { return this.emit('consultation_completed', { ticketCode: this.activeTicket?.code }) }

  startExam(sectorId: string) { return this.emit('exam_started', { ticketCode: this.activeTicket?.code, sector: sectorId }) }
  completeExam(sectorId: string) { return this.emit('exam_completed', { ticketCode: this.activeTicket?.code, sector: sectorId }) }

  depart() {
    const t = this.activeTicket
    if (t) t.done = true
    return this.emit('patient_departed', { ticketCode: t?.code })
  }
}
