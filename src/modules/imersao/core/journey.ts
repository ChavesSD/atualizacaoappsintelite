import type { EventType, JourneyStatus } from './types'

/**
 * Máquina de estados da jornada. Cada evento só é válido a partir de certos status.
 * Encaminhamentos (exame/serviço) podem se repetir: consulta -> exame -> ... -> alta.
 */
interface Transition { from: JourneyStatus[]; to: JourneyStatus }

export const transitions: Record<EventType, Transition> = {
  patient_arrived: { from: [], to: 'arrived' },
  ticket_requested: { from: ['arrived'], to: 'arrived' },
  ticket_issued: { from: ['arrived'], to: 'waiting_reception' },
  ticket_called: { from: ['waiting_reception', 'waiting_doctor', 'waiting_exam', 'waiting_service'], to: 'in_reception' }, // refinado em nextStatus
  reception_started: { from: ['waiting_reception'], to: 'in_reception' },
  reception_completed: { from: ['in_reception'], to: 'waiting_doctor' },
  doctor_called: { from: ['waiting_doctor'], to: 'waiting_doctor' },
  consultation_started: { from: ['waiting_doctor'], to: 'in_consultation' },
  consultation_completed: { from: ['in_consultation'], to: 'in_consultation' },
  referral_requested: { from: ['in_consultation'], to: 'waiting_service' },
  exam_requested: { from: ['in_consultation'], to: 'waiting_exam' },
  exam_called: { from: ['waiting_exam', 'waiting_service'], to: 'in_exam' },
  exam_started: { from: ['in_exam'], to: 'in_exam' },
  exam_completed: { from: ['in_exam'], to: 'in_consultation' }, // volta ao ponto de decisão
  patient_discharged: { from: ['in_consultation'], to: 'discharged' },
  patient_departed: { from: ['discharged'], to: 'departed' },
}

export class InvalidTransitionError extends Error {
  type: EventType
  from: JourneyStatus | null
  constructor(type: EventType, from: JourneyStatus | null) {
    super(`Transição inválida: ${type} a partir de ${from ?? 'início'}`)
    this.type = type
    this.from = from
  }
}

export function canApply(type: EventType, current: JourneyStatus | null): boolean {
  const t = transitions[type]
  if (current === null) return type === 'patient_arrived'
  return t.from.includes(current)
}

export function nextStatus(type: EventType, current: JourneyStatus | null): JourneyStatus {
  if (!canApply(type, current)) throw new InvalidTransitionError(type, current)
  if (type === 'ticket_called' || type === 'doctor_called') return current as JourneyStatus
  return transitions[type].to
}
