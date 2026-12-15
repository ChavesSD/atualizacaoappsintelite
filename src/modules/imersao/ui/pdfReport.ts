import type { SimEvent } from '../core/types'
import { EVENT_LABELS, computeMetrics, insights, stageDurations } from '../core/reports'
import { fmtDur } from './format'

/** Relatório em PDF (texto), gerado só a partir dos eventos registrados. */
export async function downloadPdf(events: SimEvent[]) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF()
  const m = computeMetrics(events)
  let y = 18
  const line = (t: string, size = 10, bold = false) => {
    doc.setFontSize(size)
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    for (const l of doc.splitTextToSize(t, 180) as string[]) {
      if (y > 280) { doc.addPage(); y = 18 }
      doc.text(l, 15, y)
      y += size * 0.5 + 2
    }
  }
  line('Intelite Tecnologia — Atendimento Inteligente', 15, true)
  line('Relatório da jornada simulada (dados fictícios de demonstração)', 10)
  y += 4
  line('Indicadores', 12, true)
  line(`• Senhas emitidas: ${m.ticketsIssued}`)
  line(`• Pacientes com alta: ${m.patientsServed}`)
  line(`• Pendentes: ${m.pending}`)
  line(`• Encaminhamentos: ${m.referrals}`)
  line(`• Espera na recepção: ${fmtDur(m.waitReceptionMs)}`)
  line(`• Espera pelo médico: ${fmtDur(m.waitDoctorMs)}`)
  line(`• Tempo de consulta: ${fmtDur(m.consultationMs)}`)
  line(`• Permanência na clínica: ${fmtDur(m.totalStayMs)}`)
  y += 3
  line('Tempo por etapa', 12, true)
  stageDurations(events).forEach(s => line(`• ${s.label} (${s.kind}): ${fmtDur(s.ms)}`))
  y += 3
  line('Análise', 12, true)
  insights(events).forEach(t => line(`• ${t}`))
  y += 3
  line('Linha do tempo', 12, true)
  events.forEach(e => line(`${new Date(e.at).toLocaleTimeString('pt-BR')} — ${EVENT_LABELS[e.type]}${e.ticketCode ? ` (senha ${e.ticketCode})` : ''}`))
  y += 4
  line('Gerado pela simulação. Não representa dados de uma clínica real.', 8)
  doc.save('relatorio-atendimento-inteligente.pdf')
}
