import { useState } from 'react'
import { useDialogFocus } from './useDialogFocus'
import { useGame } from '../game/store'

/** Consulta simulada. As três decisões alteram o fluxo e geram eventos. */
export function DoctorUI() {
  const dlgRef = useDialogFocus()
  const { sim, startConsultation, decide, openModal } = useGame()
  const returning = sim.events.some(e => e.type === 'exam_completed')
  const [step, setStep] = useState<'greet' | 'talk' | 'decide'>(returning ? 'talk' : 'greet')

  const begin = () => { startConsultation(); setStep('talk') }

  return (
    <div ref={dlgRef} tabIndex={-1} className="fixed inset-0 z-20 grid place-items-end bg-black/40 p-4 sm:place-items-center outline-none" role="dialog" aria-modal="true" aria-label="Consulta médica">
      <div className="w-full max-w-xl rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-widest text-sky-700">Consultório 02 · Dr. Teste</p>
        {step === 'greet' && (
          <>
            <p className="mt-3 text-lg">“Olá! Pode entrar. Vamos iniciar sua consulta.”</p>
            <button onClick={begin} className="mt-5 rounded-full bg-sky-600 px-6 py-2 font-bold text-white">Sentar e iniciar consulta</button>
          </>
        )}
        {step === 'talk' && (
          <>
            <p className="mt-3 text-lg">{returning
              ? '“Seus exames já estão registrados no sistema. Vamos concluir o seu atendimento.”'
              : '“Como você tem se sentido? Já olhei o seu histórico, que está organizado no sistema desde a recepção.”'}</p>
            <p className="mt-2 text-xs text-slate-500">Simulação: o médico registra a consulta e decide o próximo passo.</p>
            <button onClick={() => setStep('decide')} className="mt-5 rounded-full bg-sky-600 px-6 py-2 font-bold text-white">Continuar</button>
          </>
        )}
        {step === 'decide' && (
          <>
            <p className="mt-3 text-lg">“Concluímos a consulta. O que faremos agora?”</p>
            <div className="mt-4 grid gap-3">
              <button onClick={() => decide('finish')} className="rounded-xl border-2 border-sky-600 p-4 text-left hover:bg-sky-50"><b>A — Consulta finalizada.</b><br /><span className="text-sm text-slate-600">Você recebe alta e segue para a saída.</span></button>
              <button onClick={() => decide('exam')} className="rounded-xl border-2 border-teal-600 p-4 text-left hover:bg-teal-50"><b>B — Encaminhar para exames.</b><br /><span className="text-sm text-slate-600">Solicitação registrada; aguarde a chamada no painel.</span></button>
              <button onClick={() => decide('referral')} className="rounded-xl border-2 border-indigo-600 p-4 text-left hover:bg-indigo-50"><b>C — Encaminhar para outro atendimento.</b><br /><span className="text-sm text-slate-600">Atendimento complementar na clínica.</span></button>
            </div>
          </>
        )}
        <button onClick={() => openModal(null)} className="mt-4 block text-xs text-slate-600 underline">Voltar ao ambiente</button>
      </div>
    </div>
  )
}
