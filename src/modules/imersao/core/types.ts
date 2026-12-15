export type EventType =
  | 'patient_arrived' | 'ticket_requested' | 'ticket_issued' | 'ticket_called'
  | 'reception_started' | 'reception_completed' | 'doctor_called'
  | 'consultation_started' | 'consultation_completed'
  | 'exam_requested' | 'exam_called' | 'exam_started' | 'exam_completed'
  | 'referral_requested' | 'patient_discharged' | 'patient_departed'

export interface SimEvent {
  id: number
  type: EventType
  patientId: string
  ticketCode?: string
  sector?: string
  at: number // epoch ms (relógio simulado)
  status: JourneyStatus
  meta?: Record<string, string | number>
}

export type JourneyStatus =
  | 'arrived' | 'ticket_issued' | 'waiting_reception' | 'in_reception'
  | 'waiting_doctor' | 'in_consultation' | 'waiting_exam' | 'in_exam'
  | 'waiting_service' | 'in_service' | 'discharged' | 'departed'

/** Categoria de atendimento configurável (tipos de senha do totem). */
export interface Category { id: string; label: string; letter: string; priority: boolean; color: string }
/** Setor/destino de chamada (guichê, consultório, sala de exame). */
export interface Sector { id: string; label: string; kind: 'reception' | 'doctor' | 'exam' | 'service' }

export interface Ticket {
  code: string
  seq: number
  categoryId: string
  issuedAt: number
  patientId: string
  /** setor para o qual a senha está atualmente fila */
  sectorId: string
  calledAt?: number
  done?: boolean
}

export interface CallRecord { ticketCode: string; sectorId: string; at: number; /** primeiro nome do paciente (depois que a recepção cadastrou) */ name?: string }
