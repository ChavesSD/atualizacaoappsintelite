import Link from 'next/link'
import { useDialogFocus } from './useDialogFocus'
import { useState } from 'react'
import { useGame } from '../game/store'
import { useSettings } from '../game/settings'
import { stopNarration, useNarration } from '../game/narration'
import { useMusic } from '../game/music'

export function PauseUI() {
  const dlgRef = useDialogFocus()
  const { openModal, reset, start } = useGame()
  const { reduceMotion, setReduceMotion } = useSettings()
  const { muted, volume, subtitles, setMuted, setVolume, setSubtitles } = useNarration()
  const music = useMusic()
  const [confirm, setConfirm] = useState<null | 'restart' | 'home'>(null)

  return (
    <div ref={dlgRef} tabIndex={-1} className="fixed inset-0 z-30 grid place-items-center bg-black/65 p-4 outline-none" role="dialog" aria-modal="true" aria-label="Menu de pausa">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-widest text-sky-700">Pausado</p>
        <h2 className="text-2xl font-black">Menu</h2>
        <p className="text-xs text-slate-500">A simulação está parada: nenhuma chamada acontece enquanto o jogo está em pausa.</p>

        <button onClick={() => openModal(null)} className="mt-4 w-full rounded-full bg-[#3F85C9] py-3 font-bold text-white">Continuar</button>

        <div className="mt-4 space-y-3 rounded-xl bg-slate-50 p-4 text-sm">
          <label className="flex items-center justify-between gap-3">Volume
            <input type="range" min={0} max={1} step={0.05} value={volume} onChange={e => setVolume(Number(e.target.value))} aria-label="Volume" className="w-40" />
          </label>
          <label className="flex items-center justify-between gap-3">Música
            <input type="range" min={0} max={1} step={0.05} value={music.volume} onChange={e => music.setVolume(Number(e.target.value))} aria-label="Volume da música" className="w-40" />
          </label>
          <label className="flex items-center justify-between"><span>Silenciar música</span><input type="checkbox" checked={music.muted} onChange={e => music.setMuted(e.target.checked)} /></label>
          <label className="flex items-center justify-between">Silenciar narração e sons<input type="checkbox" checked={muted} onChange={e => setMuted(e.target.checked)} /></label>
          <label className="flex items-center justify-between">Legendas<input type="checkbox" checked={subtitles} onChange={e => setSubtitles(e.target.checked)} /></label>
          <label className="flex items-center justify-between">Reduzir movimentos de câmera<input type="checkbox" checked={reduceMotion} onChange={e => setReduceMotion(e.target.checked)} /></label>
          <button onClick={stopNarration} className="text-left text-sky-700 underline">Pular narração atual</button>
          <button onClick={() => openModal('tutorial')} className="block text-left text-sky-700 underline">Ver controles</button>
        </div>

        <Link href="/" className="mt-4 block w-full rounded-full border border-slate-300 py-2 text-center text-sm font-semibold text-slate-900 no-underline">Voltar ao SuportHub</Link>

        {confirm === null ? (
          <div className="mt-4 flex gap-3 text-sm font-semibold">
            <button onClick={() => setConfirm('restart')} className="flex-1 rounded-full border border-slate-300 py-2">Reiniciar jornada</button>
            <button onClick={() => setConfirm('home')} className="flex-1 rounded-full border border-slate-300 py-2">Voltar ao início</button>
          </div>
        ) : (
          <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm">
            <p>{confirm === 'restart' ? 'Reiniciar do começo? O progresso e os registros desta jornada serão apagados.' : 'Voltar ao início? O progresso e os registros desta jornada serão apagados.'}</p>
            <div className="mt-2 flex gap-3">
              <button onClick={() => (confirm === 'restart' ? start() : reset())} className="rounded-full bg-amber-600 px-4 py-1.5 font-bold text-white">Sim</button>
              <button onClick={() => setConfirm(null)} className="rounded-full border px-4 py-1.5">Cancelar</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
