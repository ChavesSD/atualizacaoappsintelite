import { useState } from 'react'
import { useDialogFocus } from './useDialogFocus'
import { useGame } from '../game/store'

export function ExamUI() {
  const dlgRef = useDialogFocus()
  const { calling, doExam, openModal, sim } = useGame()
  const [running, setRunning] = useState(false)
  const label = sim.config.sectors.find(s => s.id === calling)?.label ?? 'Setor'

  return (
    <div ref={dlgRef} tabIndex={-1} className="fixed inset-0 z-20 grid place-items-end bg-black/40 p-4 sm:place-items-center outline-none" role="dialog" aria-modal="true" aria-label="Exame">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-widest text-teal-700">{label}</p>
        <p className="mt-3 text-lg">“Olá! Sua senha foi chamada. Vamos realizar o procedimento solicitado pelo médico.”</p>
        {!running ? (
          <button onClick={() => { setRunning(true); doExam() }} className="mt-5 rounded-full bg-teal-600 px-6 py-2 font-bold text-white">Realizar procedimento</button>
        ) : (
          <div className="mt-5">
            <p className="text-sm text-slate-600">Procedimento simulado em andamento…</p>
            <div className="mt-2 h-2 overflow-hidden rounded bg-slate-200"><div className="h-full w-full origin-left animate-[fill_3.5s_linear_both] bg-teal-600" /></div>
            <style>{'@keyframes fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}'}</style>
          </div>
        )}
        {!running && <button onClick={() => openModal(null)} className="mt-4 block text-xs text-slate-600 underline">Voltar</button>}
      </div>
    </div>
  )
}
