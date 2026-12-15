import { NARRATIONS } from '../game/narrationTexts'
import { narrate, stopNarration, useNarration } from '../game/narration'
import { useGame } from '../game/store'
import { Icon } from '@/components/ui'

/** Introdução narrada: o texto é revelado frase a frase junto com a voz. */
export default function NarratedIntro() {
  const goSelect = useGame(s => s.goSelect)
  const current = useNarration(s => s.current)
  const sentences = NARRATIONS.intro
  const playing = current?.id === 'intro'
  const idx = playing ? current.index : sentences.length - 1
  const finished = !playing

  return (
    <main className="grid h-full place-items-center overflow-auto bg-gradient-to-br from-[#07121f] to-[#093963] p-6">
      <div className="max-w-2xl">
        <p className="text-xs font-bold tracking-widest text-sky-300">INTELITE TECNOLOGIA</p>
        <div className="mt-4 space-y-3 text-lg leading-relaxed" aria-live="polite">
          {sentences.map((t, i) => (
            <p key={t} className={`transition-all duration-500 ${i > idx ? 'opacity-0' : i === idx && playing ? 'opacity-100' : 'opacity-50'}`}>{t}</p>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button onClick={() => { stopNarration(); goSelect() }} className={`rounded-full px-8 py-3 font-bold ${finished ? 'bg-[#3F85C9]' : 'border border-white/40'}`}>
            {finished ? 'CONTINUAR' : 'Pular introdução'}
          </button>
          <button onClick={() => narrate('intro')} className="inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-3 text-sm"><Icon name="refresh" size={16} /> Reproduzir novamente</button>
        </div>
      </div>
    </main>
  )
}
