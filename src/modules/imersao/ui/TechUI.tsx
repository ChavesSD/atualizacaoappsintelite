import { useState } from 'react'
import { useDialogFocus } from './useDialogFocus'
import { useGame } from '../game/store'

const FAQ: { q: string; a: string }[] = [
  { q: 'Como funciona o totem de senhas?', a: 'O paciente escolhe o tipo de atendimento na tela, o totem emite a senha impressa e ela já entra na fila. O mesmo evento alimenta o painel e os relatórios do gestor.' },
  { q: 'Como o painel chama a senha?', a: 'A recepção, o consultório ou a sala chamam e a TV mostra serviço, SENHA e GUICHÊ, com aviso sonoro e voz. A chamada também aparece na tela do totem.' },
  { q: 'O que o gestor consegue ver?', a: 'Tempo de espera e de atendimento por etapa, atendimentos por setor e a análise da jornada, tudo calculado a partir dos eventos reais, com exportação em PDF e CSV.' },
  { q: 'Preciso de ajuda com o equipamento', a: 'Posso verificar o totem, o painel ou a rede. Fale com a equipe Intelite: (83) 3512-5222 · intelitetecnologia@gmail.com.' },
]

/** Conversa com JL, técnico da Intelite (perguntas e respostas fixas). */
export function TechUI() {
  const dlgRef = useDialogFocus()
  const close = () => useGame.getState().openModal(null)
  const [open, setOpen] = useState<number | null>(null)
  return (
    <div ref={dlgRef} tabIndex={-1} className="fixed inset-0 z-30 grid place-items-center bg-black/60 p-4 outline-none" role="dialog" aria-modal="true" aria-label="Técnico JL">
      <div className="max-h-[92vh] w-full max-w-lg overflow-auto bg-white p-6 text-slate-900">
        <p className="text-xs font-bold uppercase tracking-widest text-sky-700">Técnico Intelite</p>
        <h2 className="mt-1 text-xl">JL</h2>
        <p className="mt-2 text-lg">“Oi, meu nome é JL, sou técnico da Intelite. No que posso ajudar?”</p>
        <ul className="mt-4 space-y-2">
          {FAQ.map((f, i) => (
            <li key={f.q}>
              <button onClick={() => setOpen(open === i ? null : i)} className="w-full border-2 border-slate-300 bg-slate-100 px-3 py-2 text-left text-lg hover:bg-sky-100">{f.q}</button>
              {open === i && <p className="border-2 border-t-0 border-slate-300 bg-sky-50 px-3 py-2 text-lg">{f.a}</p>}
            </li>
          ))}
        </ul>
        <button onClick={close} className="mt-5 w-full bg-[#3F85C9] py-3 text-lg font-bold text-white hover:bg-sky-600">Obrigado, JL!</button>
      </div>
    </div>
  )
}
