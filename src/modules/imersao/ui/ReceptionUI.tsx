import { useState } from 'react'
import { useDialogFocus } from './useDialogFocus'
import { useGame } from '../game/store'
import { defaultConfig } from '../core/config'
import { maskPhone } from './format'

/** Diálogo com a recepcionista + formulário simulado (dados fictícios, não são armazenados). */
export function ReceptionUI() {
  const dlgRef = useDialogFocus()
  const { ticket, completeReception, openModal } = useGame()
  const [step, setStep] = useState<'dialog' | 'form' | 'confirm'>('dialog')
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const cat = defaultConfig.categories.find(c => c.id === ticket?.categoryId)
  const valid = nome.trim().length >= 2 && telefone.replace(/\D/g, '').length >= 10

  return (
    <div ref={dlgRef} tabIndex={-1} className="fixed inset-0 z-20 grid place-items-end bg-black/40 p-4 sm:place-items-center outline-none" role="dialog" aria-modal="true" aria-label="Recepção">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-widest text-sky-700">Recepção</p>
        {step === 'dialog' && (
          <>
            <p className="mt-3 text-lg">“Bom dia! Seja bem-vindo à nossa clínica. Poderia informar seu nome e telefone para realizarmos seu cadastro?”</p>
            <p className="mt-3 text-sm text-slate-500">Na recepção, a identificação do paciente é registrada e acompanhada pelo sistema, com mais controle sobre o fluxo de pessoas.</p>
            <button onClick={() => setStep('form')} className="mt-5 rounded-full bg-sky-600 px-6 py-2 font-bold text-white">Responder</button>
          </>
        )}
        {step === 'form' && (
          <form className="mt-3 space-y-3" onSubmit={e => { e.preventDefault(); if (valid) setStep('confirm') }}>
            <p className="text-xs text-amber-700">Demonstração: use dados fictícios. Nada é enviado nem guardado.</p>
            <label className="block text-sm font-semibold">Nome
              <input value={nome} onChange={e => setNome(e.target.value)} maxLength={60} autoFocus className="mt-1 w-full rounded-lg border px-3 py-2" placeholder="Ex.: Paciente Teste" />
            </label>
            <label className="block text-sm font-semibold">Telefone
              <input value={telefone} onChange={e => setTelefone(maskPhone(e.target.value))} maxLength={15} inputMode="tel" className="mt-1 w-full rounded-lg border px-3 py-2" placeholder="(00) 00000-0000" />
            </label>
            <div className="text-sm">Tipo de atendimento: <b>{cat?.label}</b> · Senha <b>{ticket?.code}</b></div>
            <button disabled={!valid} className="rounded-full bg-sky-600 px-6 py-2 font-bold text-white disabled:opacity-40">Continuar</button>
          </form>
        )}
        {step === 'confirm' && (
          <div className="mt-3 space-y-3">
            <p className="text-lg">Confirme os dados:</p>
            <ul className="rounded-lg bg-slate-100 p-3 text-sm">
              <li>Nome: <b>{nome}</b></li><li>Telefone: <b>{telefone}</b></li>
              <li>Atendimento: <b>{cat?.label}</b></li><li>Senha: <b>{ticket?.code}</b></li>
            </ul>
            <div className="flex gap-3">
              <button onClick={() => setStep('form')} className="rounded-full border px-5 py-2 font-semibold">Corrigir</button>
              <button onClick={() => completeReception({ nome: nome.trim(), telefone: telefone.trim() })} className="rounded-full bg-sky-600 px-6 py-2 font-bold text-white">Confirmar cadastro</button>
            </div>
          </div>
        )}
        <button onClick={() => openModal(null)} className="mt-4 block text-xs text-slate-600 underline">Voltar</button>
      </div>
    </div>
  )
}
