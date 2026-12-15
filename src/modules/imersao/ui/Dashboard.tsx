import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useGame } from '../game/store'
import { defaultConfig } from '../core/config'
import { EVENT_LABELS, computeMetrics, eventsPerMinute, eventsToCsv, insights, stageDurations } from '../core/reports'
import { downloadBlob, fmtDur } from './format'
import { downloadPdf } from './pdfReport'

const Card = ({ k, v }: { k: string; v: string | number }) => (
  <div className="rounded-xl bg-white/10 p-4"><div className="text-xs text-sky-300">{k}</div><div className="text-2xl font-black">{v}</div></div>
)

/** Alternativa em texto de um gráfico: os mesmos números em tabela, para leitor de tela e para conferência. */
function DataTable({ caption, cols, rows }: { caption: string; cols: [string, string]; rows: (string | number)[][] }) {
  return (
    <details className="mt-1 text-xs text-slate-300">
      <summary className="cursor-pointer py-2">Ver dados em tabela</summary>
      <table className="w-full text-left">
        <caption className="sr-only">{caption}</caption>
        <thead><tr><th scope="col" className="py-1 pr-2">{cols[0]}</th><th scope="col" className="py-1">{cols[1]}</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}><td className="py-0.5 pr-2">{r[0]}</td><td className="py-0.5">{r[1]}</td></tr>)}</tbody>
      </table>
    </details>
  )
}

export default function Dashboard() {
  const { events, reset, showCredits } = useGame()
  const m = computeMetrics(events)
  const stages = stageDurations(events).map(s => ({ ...s, seg: Math.round(s.ms / 1000) }))
  const sectors = Object.entries(m.bySector).map(([id, n]) => ({ setor: defaultConfig.sectors.find(s => s.id === id)?.label ?? id, atendimentos: n }))
  const cats = Object.entries(m.byCategory).map(([id, n]) => ({ name: defaultConfig.categories.find(c => c.id === id)?.label ?? id, value: n, color: defaultConfig.categories.find(c => c.id === id)?.color ?? '#999' }))
  const flow = eventsPerMinute(events)
  const t0 = events[0]?.at ?? 0

  return (
    <main className="h-full overflow-auto bg-[#07121f] p-4 sm:p-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-widest text-sky-300">PAINEL DO GESTOR</p>
            <h1 className="text-2xl font-black">O que aconteceu na sua clínica</h1>
            <p className="text-xs text-slate-400">Calculado a partir dos {events.length} eventos registrados na simulação (dados fictícios).</p>
          </div>
          <div className="flex flex-wrap gap-2 text-sm font-bold">
            <button onClick={() => downloadPdf(events)} className="rounded-full bg-[#3F85C9] px-5 py-2">Gerar PDF</button>
            <button onClick={() => downloadBlob('﻿' + eventsToCsv(events), 'jornada-atendimento-inteligente.csv', 'text/csv;charset=utf-8')} className="rounded-full bg-white/15 px-5 py-2">Exportar CSV</button>
            <button onClick={reset} className="rounded-full border border-white/30 px-5 py-2">Reiniciar</button>
          </div>
        </header>

        <section className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Card k="Senhas emitidas" v={m.ticketsIssued} />
          <Card k="Pacientes atendidos" v={m.patientsServed} />
          <Card k="Pendentes" v={m.pending} />
          <Card k="Encaminhamentos" v={m.referrals} />
          <Card k="Espera na recepção" v={fmtDur(m.waitReceptionMs)} />
          <Card k="Espera pelo médico" v={fmtDur(m.waitDoctorMs)} />
          <Card k="Tempo de consulta" v={fmtDur(m.consultationMs)} />
          <Card k="Permanência na clínica" v={fmtDur(m.totalStayMs)} />
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-white/5 p-4">
            <h3 className="mb-2 text-sm font-bold">Tempo por etapa (segundos)</h3>
            <div className="h-64" role="img" aria-label="Gráfico de barras: tempo em segundos de cada etapa. Os valores estão na tabela abaixo."><ResponsiveContainer>
              <BarChart data={stages} layout="vertical" margin={{ left: 40 }}>
                <CartesianGrid stroke="#ffffff22" /><XAxis type="number" stroke="#9fb3c8" /><YAxis type="category" dataKey="label" width={150} stroke="#9fb3c8" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#0b1220', border: 'none' }} />
                <Bar dataKey="seg" name="segundos">{stages.map(s => <Cell key={s.key} fill={s.kind === 'espera' ? '#f59e0b' : '#3F85C9'} />)}</Bar>
              </BarChart></ResponsiveContainer></div>
            <DataTable caption="Tempo por etapa" cols={['Etapa', 'Segundos']} rows={stages.map(x => [x.label, x.seg])} />
            <p className="text-[11px] text-slate-400">Laranja = espera · Azul = atendimento</p>
          </div>
          <div className="rounded-xl bg-white/5 p-4">
            <h3 className="mb-2 text-sm font-bold">Atendimentos por setor</h3>
            <div className="h-64" role="img" aria-label="Gráfico de barras: atendimentos por setor. Os valores estão na tabela abaixo."><ResponsiveContainer>
              <BarChart data={sectors} margin={{ bottom: 30 }}>
                <CartesianGrid stroke="#ffffff22" /><XAxis dataKey="setor" stroke="#9fb3c8" tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" /><YAxis allowDecimals={false} stroke="#9fb3c8" />
                <Tooltip contentStyle={{ background: '#0b1220', border: 'none' }} /><Bar dataKey="atendimentos" fill="#0E8A7D" />
              </BarChart></ResponsiveContainer></div>
            <DataTable caption="Atendimentos por setor" cols={['Setor', 'Atendimentos']} rows={sectors.map(x => [x.setor, x.atendimentos])} />
          </div>
          <div className="rounded-xl bg-white/5 p-4">
            <h3 className="mb-2 text-sm font-bold">Distribuição das senhas por categoria</h3>
            <div className="h-56" role="img" aria-label="Gráfico de pizza: senhas por categoria. Os valores estão na tabela abaixo."><ResponsiveContainer>
              <PieChart><Pie data={cats} dataKey="value" nameKey="name" label>{cats.map(c => <Cell key={c.name} fill={c.color} />)}</Pie><Tooltip contentStyle={{ background: '#0b1220', border: 'none' }} /></PieChart>
            </ResponsiveContainer></div>
            <DataTable caption="Senhas por categoria" cols={['Categoria', 'Senhas']} rows={cats.map(x => [x.name, x.value])} />
          </div>
          <div className="rounded-xl bg-white/5 p-4">
            <h3 className="mb-2 text-sm font-bold">Movimentação ao longo da jornada (eventos por minuto)</h3>
            <div className="h-56" role="img" aria-label="Gráfico de barras: eventos por minuto ao longo da jornada. Os valores estão na tabela abaixo."><ResponsiveContainer>
              <BarChart data={flow}><CartesianGrid stroke="#ffffff22" /><XAxis dataKey="minuto" stroke="#9fb3c8" tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} stroke="#9fb3c8" /><Tooltip contentStyle={{ background: '#0b1220', border: 'none' }} /><Bar dataKey="eventos" fill="#6366f1" /></BarChart>
            </ResponsiveContainer></div>
            <DataTable caption="Eventos por minuto" cols={['Minuto', 'Eventos']} rows={flow.map(x => [x.minuto, x.eventos])} />
          </div>
        </section>

        <section className="mt-6 rounded-xl bg-white/5 p-4">
          <h3 className="text-sm font-bold">Análise gerencial</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-300">{insights(events).map(t => <li key={t}>{t}</li>)}</ul>
        </section>

        <section className="mt-6 rounded-xl bg-white/5 p-4">
          <h3 className="text-sm font-bold">Histórico da jornada do paciente</h3>
          <ol className="mt-3 space-y-1 text-sm">
            {events.map(e => (
              <li key={e.id} className="flex gap-3"><span className="w-20 shrink-0 font-mono text-sky-300">+{fmtDur(e.at - t0)}</span><span>{EVENT_LABELS[e.type]}{e.ticketCode ? ` · ${e.ticketCode}` : ''}{e.sector ? ` · ${defaultConfig.sectors.find(s => s.id === e.sector)?.label ?? e.sector}` : ''}</span></li>
            ))}
          </ol>
        </section>

        <footer className="my-8 text-center">
          <p className="text-lg font-bold">INTELITE TECNOLOGIA</p>
          <p className="text-sm text-slate-300">Transformando o atendimento por meio da tecnologia e da inteligência.</p>
          <button onClick={showCredits} className="mt-4 rounded-full border border-white/40 px-5 py-2 text-sm font-semibold">Créditos e contato</button>
        </footer>
      </div>
    </main>
  )
}
