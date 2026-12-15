import type { SimEvent } from './types'

const first = (evs: SimEvent[], type: SimEvent['type']) => evs.find(e => e.type === type)
const last = (evs: SimEvent[], type: SimEvent['type']) => [...evs].reverse().find(e => e.type === type)
const diff = (a?: SimEvent, b?: SimEvent) => (a && b ? b.at - a.at : null)

export interface Metrics {
  ticketsIssued: number
  patientsServed: number
  pending: number
  waitReceptionMs: number | null
  waitDoctorMs: number | null
  consultationMs: number | null
  totalStayMs: number | null
  referrals: number
  bySector: Record<string, number>
  byCategory: Record<string, number>
  timeline: { at: number; type: SimEvent['type']; sector?: string; ticketCode?: string }[]
}

/** Todas as métricas derivam exclusivamente do log de eventos. */
export function computeMetrics(events: SimEvent[]): Metrics {
  const bySector: Record<string, number> = {}
  const byCategory: Record<string, number> = {}
  for (const e of events) {
    if (e.sector && ['reception_started', 'consultation_started', 'exam_started'].includes(e.type)) bySector[e.sector] = (bySector[e.sector] ?? 0) + 1
    if (e.type === 'ticket_requested' && e.meta?.category) byCategory[String(e.meta.category)] = (byCategory[String(e.meta.category)] ?? 0) + 1
  }
  const departed = !!first(events, 'patient_departed')
  return {
    ticketsIssued: events.filter(e => e.type === 'ticket_issued').length,
    patientsServed: events.filter(e => e.type === 'patient_discharged').length,
    pending: events.some(e => e.type === 'patient_arrived') && !departed ? 1 : 0,
    waitReceptionMs: diff(first(events, 'ticket_issued'), first(events, 'reception_started')),
    waitDoctorMs: diff(first(events, 'reception_completed'), first(events, 'consultation_started')),
    consultationMs: diff(first(events, 'consultation_started'), first(events, 'consultation_completed')),
    totalStayMs: diff(first(events, 'patient_arrived'), last(events, 'patient_departed')),
    referrals: events.filter(e => e.type === 'exam_requested' || e.type === 'referral_requested').length,
    bySector,
    byCategory,
    timeline: events.map(e => ({ at: e.at, type: e.type, sector: e.sector, ticketCode: e.ticketCode })),
  }
}

export function eventsToCsv(events: SimEvent[]): string {
  const head = 'id;tipo;paciente;senha;setor;horario;status'
  const q = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const rows = events.map(e => [e.id, e.type, e.patientId, e.ticketCode ?? '', e.sector ?? '', new Date(e.at).toISOString(), e.status].map(q).join(';'))
  return [head, ...rows].join('\n')
}

export const EVENT_LABELS: Record<SimEvent['type'], string> = {
  patient_arrived: 'Chegada à clínica',
  ticket_requested: 'Solicitação de senha no totem',
  ticket_issued: 'Senha emitida',
  ticket_called: 'Chamada para recepção',
  reception_started: 'Início do atendimento na recepção',
  reception_completed: 'Cadastro concluído',
  doctor_called: 'Chamada para consulta',
  consultation_started: 'Início da consulta',
  consultation_completed: 'Consulta concluída',
  exam_requested: 'Encaminhamento para exames',
  referral_requested: 'Encaminhamento para outro atendimento',
  exam_called: 'Chamada para setor',
  exam_started: 'Início do procedimento',
  exam_completed: 'Procedimento concluído',
  patient_discharged: 'Atendimento finalizado (alta)',
  patient_departed: 'Saída da clínica',
}

export interface Stage { key: string; label: string; kind: 'espera' | 'atendimento'; ms: number }

/** Soma pares início→fim a partir do log. Esperas e atendimentos separados para apontar gargalos. */
export function stageDurations(events: SimEvent[]): Stage[] {
  const pair = (start: SimEvent['type'], end: SimEvent['type']) => {
    let total = 0
    let open: SimEvent | undefined
    for (const e of events) {
      if (e.type === start) open = e
      else if (e.type === end && open) { total += e.at - open.at; open = undefined }
    }
    return total
  }
  const waitExam = (() => {
    let total = 0
    let open: SimEvent | undefined
    for (const e of events) {
      if (e.type === 'exam_requested' || e.type === 'referral_requested') open = e
      else if (e.type === 'exam_started' && open) { total += e.at - open.at; open = undefined }
    }
    return total
  })()
  const stages: Stage[] = [
    { key: 'espRec', label: 'Espera pela recepção', kind: 'espera', ms: pair('ticket_issued', 'reception_started') },
    { key: 'rec', label: 'Recepção', kind: 'atendimento', ms: pair('reception_started', 'reception_completed') },
    { key: 'espMed', label: 'Espera pelo médico', kind: 'espera', ms: pair('reception_completed', 'consultation_started') },
    { key: 'cons', label: 'Consulta', kind: 'atendimento', ms: pair('consultation_started', 'consultation_completed') },
    { key: 'espEx', label: 'Espera por exames/atend.', kind: 'espera', ms: waitExam },
    { key: 'ex', label: 'Exames/atendimento compl.', kind: 'atendimento', ms: pair('exam_started', 'exam_completed') },
  ]
  return stages.filter(s => s.ms > 0)
}

/** Texto de análise gerencial derivado dos números reais da simulação. */
export function insights(events: SimEvent[]): string[] {
  const st = stageDurations(events)
  const out: string[] = []
  const waits = st.filter(s => s.kind === 'espera')
  if (waits.length) {
    const worst = waits.reduce((a, b) => (b.ms > a.ms ? b : a))
    out.push(`Maior espera da jornada: ${worst.label.toLowerCase()} (${Math.round(worst.ms / 1000)} s). É o primeiro ponto a observar para identificar gargalos.`)
  }
  const refs = events.filter(e => e.type === 'exam_requested' || e.type === 'referral_requested').length
  out.push(refs ? `${refs} encaminhamento(s) registrado(s): cada um cria uma nova etapa rastreável e alimenta o tempo total de permanência.` : 'Nenhum encaminhamento: jornada direta, sem etapas adicionais.')
  out.push('Com muitos pacientes, esses mesmos eventos permitem comparar setores, identificar horários de pico e redistribuir profissionais.')
  return out
}

export function eventsPerMinute(events: SimEvent[]): { minuto: string; eventos: number }[] {
  if (!events.length) return []
  const t0 = events[0].at
  const buckets: Record<number, number> = {}
  for (const e of events) { const m = Math.floor((e.at - t0) / 60000); buckets[m] = (buckets[m] ?? 0) + 1 }
  const max = Math.max(...Object.keys(buckets).map(Number))
  return Array.from({ length: max + 1 }, (_, m) => ({ minuto: `${m}–${m + 1} min`, eventos: buckets[m] ?? 0 }))
}
