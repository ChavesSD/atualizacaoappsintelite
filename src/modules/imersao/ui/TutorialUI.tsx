import { useState } from 'react'
import { useDialogFocus } from './useDialogFocus'
import { isTouchDevice } from '../game/input'
import { useGame } from '../game/store'
import { Icon } from '@/components/ui'

const Key = ({ k }: { k: string }) => <kbd className="inline-block min-w-8 rounded-md border border-slate-300 bg-slate-100 px-2 py-1 text-center text-sm font-bold text-slate-800 shadow-[0_2px_0_#cbd5e1]">{k}</kbd>

/** Tutorial de controles: versão teclado/mouse e versão toque, escolhida pelo dispositivo. */
export function TutorialUI() {
  const dlgRef = useDialogFocus()
  const closeTutorial = useGame(s => s.closeTutorial)
  const [touch, setTouch] = useState(isTouchDevice())
  const [dont, setDont] = useState(false)

  return (
    <div ref={dlgRef} tabIndex={-1} className="fixed inset-0 z-30 grid place-items-center bg-black/60 p-4 outline-none" role="dialog" aria-modal="true" aria-label="Como jogar">
      <div className="max-h-[92vh] w-full max-w-lg overflow-auto rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-widest text-sky-700">Como jogar</p>
        <h2 className="mt-1 text-2xl font-black">Você é o paciente</h2>
        <p className="mt-1 text-sm text-slate-600">Ande pela clínica, use os equipamentos e acompanhe o objetivo no canto da tela. Você pode explorar à vontade.</p>

        <div className="mt-4 inline-flex rounded-full bg-slate-100 p-1 text-xs font-semibold">
          <button onClick={() => setTouch(false)} className={`rounded-full px-3 py-1 ${!touch ? 'bg-white shadow' : ''}`}>Computador</button>
          <button onClick={() => setTouch(true)} className={`rounded-full px-3 py-1 ${touch ? 'bg-white shadow' : ''}`}>Celular / tablet</button>
        </div>

        {!touch ? (
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex items-center gap-3"><span className="flex w-36 shrink-0 gap-1"><Key k="W" /><Key k="A" /><Key k="S" /><Key k="D" /></span>Andar</li>
            <li className="flex items-center gap-3"><span className="w-36 shrink-0"><Key k="Shift" /></span>Andar mais rápido</li>
            <li className="flex items-center gap-3"><span className="w-36 shrink-0"><Key k="Mouse" /> arrastar</span>Girar a câmera (ou <Key k="Q" />)</li>
            <li className="flex items-center gap-3"><span className="w-36 shrink-0"><Key k="E" /></span>Interagir com equipamentos e pessoas</li>
          </ul>
        ) : (
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-slate-400"><span className="h-4 w-4 rounded-full bg-slate-500" /></span>Joystick à esquerda para andar. Leve até a borda para correr.</li>
            <li className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center"><Icon name="touch" size={28} /></span>Arraste o dedo no lado direito da tela para girar a câmera.</li>
            <li className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-900 font-black text-white">E</span>Botão para interagir. Ele acende quando há algo por perto.</li>
          </ul>
        )}

        <div className="mt-5 rounded-xl bg-sky-50 p-3 text-sm text-sky-900">
          <b>Dica:</b> quando aparecer <span className="font-bold">“PRESSIONE E PARA INTERAGIR”</span>, você está perto de um equipamento ou pessoa. O círculo azul no chão marca esses pontos.
        </div>

        <label className="mt-4 flex items-center gap-2 text-xs text-slate-500"><input type="checkbox" checked={dont} onChange={e => setDont(e.target.checked)} /> Não mostrar novamente</label>
        <button onClick={() => closeTutorial(dont)} className="mt-4 w-full rounded-full bg-[#3F85C9] py-3 font-bold text-white hover:bg-sky-600">Entendi, começar</button>
      </div>
    </div>
  )
}
