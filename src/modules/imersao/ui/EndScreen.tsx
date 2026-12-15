import { useGame } from '../game/store'
import { computeMetrics, eventsToCsv } from '../core/reports'

const fmt = (ms: number | null) => (ms === null ? '—' : `${Math.floor(ms / 60000)} min ${Math.round((ms % 60000) / 1000)} s`)

export function EndScreen() {
  const { events, reset, showDashboard } = useGame()
  const m = computeMetrics(events)

  const download = () => {
    const url = URL.createObjectURL(new Blob(['﻿' + eventsToCsv(events)], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'jornada-atendimento-inteligente.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <main className="grid h-full place-items-center overflow-auto bg-gradient-to-br from-[#07121f] to-[#093963] p-6">
      <div className="max-w-xl text-center">
        <h1 className="text-3xl font-black">Seu atendimento foi finalizado!</h1>
        <p className="mt-3 text-slate-300">Você acabou de vivenciar como funciona o Atendimento Inteligente da Intelite Tecnologia. Cada etapa da jornada foi organizada, registrada e integrada. Mas existe outro lado dessa experiência: a gestão.</p>
        <dl className="mt-6 grid grid-cols-2 gap-3 text-left text-sm">
          {[
            ['Senhas emitidas', m.ticketsIssued], ['Encaminhamentos', m.referrals],
            ['Espera na recepção', fmt(m.waitReceptionMs)], ['Espera pelo médico', fmt(m.waitDoctorMs)],
            ['Consulta', fmt(m.consultationMs)], ['Permanência total', fmt(m.totalStayMs)],
          ].map(([k, v]) => <div key={String(k)} className="rounded-lg bg-white/10 p-3"><dt className="text-xs text-sky-300">{k}</dt><dd className="text-lg font-bold">{v}</dd></div>)}
        </dl>
        <p className="mt-2 text-xs text-slate-400">Indicadores calculados dos {events.length} eventos registrados nesta simulação (dados fictícios).</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button onClick={showDashboard} className="rounded-full bg-[#3F85C9] px-6 py-3 font-bold">Ver painel do gestor</button>
          <button onClick={download} className="rounded-full bg-white/15 px-6 py-3 font-bold">Exportar CSV</button>
          <button onClick={reset} className="rounded-full border border-white/40 px-6 py-3 font-semibold">Reiniciar</button>
        </div>
      </div>
    </main>
  )
}
