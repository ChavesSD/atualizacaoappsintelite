import { stopNarration, useNarration } from '../game/narration'
import { useMusic } from '../game/music'
import { Icon } from '@/components/ui'

/**
 * Legendas sincronizadas e painel de áudio único, sempre no canto superior direito:
 * música e narração/efeitos lado a lado, cada um com seu mudo e seu volume, além de legendas e "pular fala".
 */
export function NarrationOverlay() {
  const nar = useNarration()
  const music = useMusic()

  return (
    <>
      {nar.subtitles && nar.current && nar.current.id !== 'intro' && (
        <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-44 z-40 flex justify-center px-4 sm:bottom-20">
          <p className="max-w-3xl rounded-lg bg-black/75 px-4 py-2 text-center text-base leading-snug text-white">{nar.current.sentences[nar.current.index]}</p>
        </div>
      )}

      <div role="group" aria-label="Controles de áudio" className="fixed right-3 top-3 z-50 flex flex-wrap items-center justify-end gap-x-3 gap-y-1 rounded-2xl bg-black/60 px-3 py-1.5 text-xs text-white backdrop-blur sm:rounded-full">
        <div className="flex items-center gap-1.5" title="Música de fundo">
          <button type="button" onClick={() => music.setMuted(!music.muted)} aria-label="Música" aria-pressed={!music.muted} className="grid h-11 w-11 place-items-center"><Icon name={music.muted ? 'mute' : 'music'} size={18} /></button>
          <span className="hidden font-semibold sm:inline">Música</span>
          <input type="range" min={0} max={1} step={0.05} value={music.muted ? 0 : music.volume}
            onChange={e => { const v = Number(e.target.value); music.setVolume(v); if (music.muted && v > 0) music.setMuted(false) }}
            aria-label="Volume da música" className="w-16 accent-sky-400 sm:w-20" />
        </div>

        <span aria-hidden className="hidden h-4 w-px bg-white/30 sm:block" />

        <div className="flex items-center gap-1.5" title="Narração e efeitos sonoros">
          <button type="button" onClick={() => nar.setMuted(!nar.muted)} aria-label="Narração e sons" aria-pressed={!nar.muted} className="grid h-11 w-11 place-items-center"><Icon name={nar.muted ? 'mute' : 'mic'} size={18} /></button>
          <span className="hidden font-semibold sm:inline">Narração</span>
          <input type="range" min={0} max={1} step={0.05} value={nar.muted ? 0 : nar.volume}
            onChange={e => { const v = Number(e.target.value); nar.setVolume(v); if (nar.muted && v > 0) nar.setMuted(false) }}
            aria-label="Volume da narração e dos sons" className="w-16 accent-sky-400 sm:w-20" />
        </div>

        <button type="button" onClick={() => nar.setSubtitles(!nar.subtitles)} aria-pressed={nar.subtitles} aria-label="Legendas" className={`grid h-11 min-w-11 place-items-center px-2 ${nar.subtitles ? 'font-bold text-sky-300' : 'text-slate-300'}`}>CC</button>
        {nar.current && <button type="button" onClick={stopNarration} className="text-slate-200 underline">Pular fala</button>}
      </div>
    </>
  )
}
