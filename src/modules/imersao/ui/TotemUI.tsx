import { useState } from 'react'
import { useDialogFocus } from './useDialogFocus'
import { useGame } from '../game/store'
import { defaultConfig } from '../core/config'

/** Ícones de atendimento preferencial (idoso, cadeirante, gestante, adulto com criança), em SVG simples. */
const PrefIcons = () => {
  const box = 'grid h-7 w-7 place-items-center rounded-md bg-white'
  const svg = { width: 18, height: 18, viewBox: '0 0 24 24', fill: '#093963' } as const
  return (
    <div className="mt-2 flex gap-1.5" aria-label="Idosos, pessoas com deficiência, gestantes e pessoas com crianças de colo">
      <span className={box} title="Idosos"><svg {...svg}><circle cx="9" cy="4" r="2" /><path d="M7 8h4l1 5-2 1v7H8v-6l-1-7zM16 9l1 12h-1.5L14 9z" /></svg></span>
      <span className={box} title="Pessoas com deficiência"><svg {...svg}><circle cx="10" cy="4" r="2" /><path d="M9 8h2v5h5l2 6h-2l-1.5-4H9zM8 14a5 5 0 1 0 7 6l-1.3-1.2A3.2 3.2 0 1 1 9 15z" /></svg></span>
      <span className={box} title="Gestantes"><svg {...svg}><circle cx="11" cy="4" r="2" /><path d="M9 8h4l1 4c2 1 2 4 0 5v4h-2v-4h-2v4H8v-8z" /></svg></span>
      <span className={box} title="Pessoas com crianças de colo"><svg {...svg}><circle cx="8" cy="4" r="2" /><path d="M6 8h4l1 6h-1v7H8v-7H6zM17 11a1.7 1.7 0 1 1 0-3.4A1.7 1.7 0 0 1 17 11zM14.5 13h5l-.8 4h-1.2v4h-1.5v-4h-1z" /></svg></span>
    </div>
  )
}

/** QR "Pegue a senha pelo celular" (desenho decorativo, não é um QR real). */
const FakeQr = () => {
  const cells = Array.from({ length: 21 * 21 }, (_, i) => {
    const x = i % 21, y = Math.floor(i / 21)
    const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13)
    if (finder) { const fx = x > 13 ? x - 14 : x; const fy = y > 13 ? y - 14 : y; return fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5) }
    return ((x * 7 + y * 13 + x * y) % 5) < 2
  })
  return (
    <svg viewBox="0 0 21 21" className="h-12 w-12" shapeRendering="crispEdges">
      {cells.map((on, i) => on && <rect key={i} x={i % 21} y={Math.floor(i / 21)} width="1" height="1" fill="#14171f" />)}
    </svg>
  )
}

/** Tela do totem: reproduz a interface real (Atendimento Médico = D, Médico Preferencial = E com ícones, QR, idiomas). */
export function TotemUI() {
  const dlgRef = useDialogFocus()
  const { ticket, issueTicket, openModal } = useGame()
  const [printing, setPrinting] = useState(false)
  const cats = defaultConfig.categories.filter(c => c.id !== 'exames')

  const pick = (id: string) => {
    issueTicket(id)
    setPrinting(true)
  }

  return (
    <div ref={dlgRef} tabIndex={-1} className="fixed inset-0 z-20 grid place-items-center bg-black/60 p-4 outline-none" role="dialog" aria-modal="true" aria-label="Totem de autoatendimento">
      <div className="relative flex h-[min(92vh,820px)] aspect-[9/16] max-w-full flex-col overflow-hidden bg-white text-slate-900">
        {!ticket ? (
          <>
            <div className="relative p-4 pb-1">
              <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-64 rounded-full bg-sky-100" />
              <img src="/brand/logo-intelite.webp" alt="Intelite" className="relative h-5 invert" />
              <div className="relative mt-3 flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-500">Bem-vindo</p>
                  <h2 className="font-bold leading-none text-teal-900" style={{ fontFamily: 'var(--font-body)', fontSize: '1.7rem' }}>Qual atendimento<br />você procura?</h2>
                </div>
                <div className="shrink-0 border-2 border-slate-200 bg-white p-1.5 text-center shadow-sm">
                  <FakeQr />
                  <p className="mt-1 text-[11px] font-bold leading-tight text-slate-800">Pegue a senha pelo<br />celular</p>
                  <p className="text-[10px] text-slate-600">Aponte a câmera</p>
                </div>
              </div>
            </div>
            <div className="flex flex-1 flex-col justify-center gap-3 p-4">
              {cats.map(c => (
                <button key={c.id} onClick={() => pick(c.id)} style={{ background: c.color }}
                  className="flex flex-1 items-center gap-4 px-4 text-left text-white transition hover:brightness-110 active:scale-[0.98]" aria-label={`Retirar senha ${c.letter}: ${c.label}`}>
                  <span className="grid h-14 w-14 shrink-0 place-items-center bg-white font-[family-name:var(--font-body)] text-4xl font-black" style={{ color: c.color }}>{c.letter}</span>
                  <span>
                    <span className="block font-[family-name:var(--font-body)] text-2xl font-extrabold uppercase leading-none">{c.label}</span>
                    {c.priority && <PrefIcons />}
                  </span>
                </button>
              ))}
            </div>
            <div className="flex items-center justify-center gap-1 border-t px-2 pt-2 text-[10px]">
              {['Português', 'Português (PT)', 'English', 'Español'].map((l, i) => (
                <span key={l} className={`whitespace-nowrap rounded-full border px-2 py-0.5 font-bold ${i === 0 ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 text-slate-600'}`}>{l}</span>
              ))}
            </div>
            <div className="flex items-center justify-center gap-3 p-3 text-xs text-slate-500">
              <img src="/brand/logo-intelite.webp" alt="" className="h-6 invert" onError={e => (e.currentTarget.style.display = 'none')} />
              <img src="/brand/logo-atendimento-inteligente.png" alt="" className="h-6" onError={e => (e.currentTarget.style.display = 'none')} />
              <span className="font-bold text-slate-600">V 1.19</span>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-[#3F85C9] p-8 text-white"
            style={{ background: defaultConfig.categories.find(c => c.id === ticket.categoryId)?.color }}>
            <p className="font-semibold">{printing ? 'Imprimindo sua senha…' : 'Sua senha'}</p>
            <p className="text-8xl font-black">{ticket.code}</p>
            <p className="font-bold uppercase">{defaultConfig.categories.find(c => c.id === ticket.categoryId)?.label}</p>
            <Receipt code={ticket.code} issuedAt={ticket.issuedAt} label={defaultConfig.categories.find(c => c.id === ticket.categoryId)!.label} />
            <button onClick={() => openModal(null)} className="mt-4 bg-white px-8 py-3 font-bold text-slate-900">Pegar a senha na bandeja</button>
          </div>
        )}
      </div>
    </div>
  )
}

function Receipt({ code, issuedAt, label }: { code: string; issuedAt: number; label: string }) {
  const d = new Date(issuedAt)
  return (
    <div className="origin-top animate-[slide_1.6s_ease-out_both] rounded-b-md bg-white px-6 py-4 text-center font-mono text-slate-900 shadow-lg">
      <style>{'@keyframes slide{from{transform:translateY(-120%);opacity:0}to{transform:none;opacity:1}}'}</style>
      <div className="text-xs">SENHA: <b className="text-lg">{code}</b></div>
      <div className="text-xs">ATENDIMENTO: {label.toUpperCase()}</div>
      <div className="text-xs">DATA: {d.toLocaleDateString('pt-BR')} · {d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>
    </div>
  )
}
