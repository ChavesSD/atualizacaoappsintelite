import Link from 'next/link'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { uiClick, uiHover } from '../game/audio'
import { autoStartMusic } from '../game/music'
import { useGame } from '../game/store'
import { AnimatedLogo } from './AnimatedLogo'
import { Icon } from '@/components/ui'

const TitleDiorama = lazy(() => import('../game/TitleDiorama'))

/** Tela de abertura: maquete 3D da clínica (corte) sobre uma ilha flutuante, girando devagar, e o menu em um painel à esquerda. */
export default function TitleScreen() {
  const start = useGame(s => s.goNarrated)
  const [ready, setReady] = useState(false)
  const [flash, setFlash] = useState(false)
  const starting = useRef(false)

  const go = () => {
    if (starting.current) return
    starting.current = true
    uiClick()
    setFlash(true)
    setTimeout(start, 420)
  }

  useEffect(() => {
    autoStartMusic()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.code === 'Enter' || e.code === 'NumpadEnter') go() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="relative h-full w-full overflow-hidden bg-[radial-gradient(ellipse_at_70%_30%,#e9f8ff_0%,#8fd0ff_45%,#3e8fe0_100%)]">
      <style>{`
        @keyframes tsRise { from { opacity: 0; transform: translateY(18px) } to { opacity: 1; transform: none } }
        @keyframes tsBlink { 0%,100% { opacity: 1 } 50% { opacity: .35 } }
        @keyframes tsSweep { 0% { transform: translateX(-130%) skewX(-22deg) } 55%,100% { transform: translateX(330%) skewX(-22deg) } }
        @keyframes tsNeon { 0%,100% { box-shadow: 0 0 0 1px #7fd4ff, 0 0 14px rgba(70,170,255,.75), 0 0 34px rgba(70,170,255,.35), inset 0 0 18px rgba(130,210,255,.25) }
                            50% { box-shadow: 0 0 0 1px #bfeaff, 0 0 24px rgba(90,190,255,1), 0 0 56px rgba(70,170,255,.55), inset 0 0 26px rgba(160,225,255,.4) } }
        @keyframes tsScan { from { background-position: 0 0 } to { background-position: 0 24px } }
        @keyframes tsFlash { 0% { opacity: 0 } 25% { opacity: .95 } 100% { opacity: 0 } }
        @keyframes tsGlitch { 0%,100% { transform: translate(0) } 20% { transform: translate(-2px,1px) } 40% { transform: translate(2px,-1px) } 60% { transform: translate(-1px,-1px) } 80% { transform: translate(1px,1px) } }
        .ts-rise { animation: tsRise .8s cubic-bezier(.2,.8,.2,1) both }
        .ts-play { position: relative; display: inline-flex; align-items: center; gap: 16px; padding: 18px 38px 18px 26px; color: #fff; font-family: var(--font-pixel); font-weight: 400; text-transform: uppercase; letter-spacing: .18em;
          font-size: 1.05rem; background: #1f84ff; border: 4px solid #07265f; cursor: pointer; overflow: hidden; image-rendering: pixelated;
          box-shadow: inset -5px -5px 0 #0c52c4, inset 5px 5px 0 #7cc8ff, 0 7px 0 #051b45, 0 7px 0 4px #07265f, 0 0 26px rgba(70,170,255,.7); transition: transform .08s steps(2), filter .1s; text-shadow: 3px 3px 0 #07265f; }
        .ts-play::after { content: ""; position: absolute; top: 0; bottom: 0; left: 0; width: 22%; background: rgba(255,255,255,.45); animation: tsSweep 2.6s steps(14) infinite; pointer-events: none; }
        .ts-play:hover { transform: translateY(2px); filter: brightness(1.2); box-shadow: inset -5px -5px 0 #0c52c4, inset 5px 5px 0 #a6dcff, 0 5px 0 #051b45, 0 5px 0 4px #07265f, 0 0 40px rgba(110,200,255,.95); }
        .ts-play:hover .ts-arrow { animation: tsBlink .5s steps(2) infinite; }
        .ts-play:hover .ts-label { animation: tsGlitch .28s steps(2) 2; }
        .ts-play:active { transform: translateY(7px); box-shadow: inset -5px -5px 0 #0c52c4, inset 5px 5px 0 #7cc8ff, 0 0 0 4px #07265f, 0 0 20px rgba(70,170,255,.6); }
        .ts-play:focus-visible { outline: 4px solid #fff; outline-offset: 6px; }
        .ts-arrow { display: inline-block; font-size: 1.2em; }
        .ts-chip { font-family: var(--font-pixel); box-shadow: 4px 4px 0 #051b45; }
        @media (prefers-reduced-motion: reduce) { .ts-rise, .ts-play::after, .ts-flash, .ts-blink { animation: none !important } .ts-flash { opacity: 0 } .ts-play:hover .ts-label { animation: none !important } }
      `}</style>

      <div className="absolute inset-0">
        <Suspense fallback={null}>
          <TitleDiorama onReady={() => setReady(true)} />
        </Suspense>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#06182f]/55 to-transparent" />

      {/* moldura estilo HUD */}
      {['left-3 top-3 border-l-2 border-t-2', 'right-3 top-3 border-r-2 border-t-2', 'bottom-3 left-3 border-b-2 border-l-2', 'bottom-3 right-3 border-b-2 border-r-2'].map(c => (
        <span key={c} className={`pointer-events-none absolute h-8 w-8 border-white/70 ${c}`} />
      ))}

      <div className={`pointer-events-none absolute left-6 top-6 hidden items-center gap-2 text-[11px] font-bold tracking-[0.25em] text-white/90 transition-opacity duration-700 sm:flex ${ready ? 'opacity-0' : 'opacity-100'}`}>
        <span className="ts-blink inline-block h-2 w-2 rounded-full bg-sky-300" style={{ animation: 'tsBlink 1s infinite' }} />CARREGANDO…
      </div>

      <main className="relative z-10 flex h-full flex-col overflow-y-auto py-4 px-6 sm:px-14 lg:px-24">
        <div className="ts-rise my-auto max-w-lg border-4 border-[#07265f] bg-[#06182f]/85 p-6 shadow-[8px_8px_0_rgba(5,27,69,.55)] backdrop-blur-sm sm:p-8" style={{ animationDelay: '.1s' }}>
          <div className="drop-shadow-[0_4px_14px_rgba(0,0,0,.45)]"><AnimatedLogo height={60} /></div>

          <div className="ts-chip mt-7 inline-flex items-center gap-3 border-2 border-sky-200 bg-[#0b3a7a] px-4 py-1.5 text-[0.6rem] font-normal uppercase tracking-[0.4em] text-white">
            <span className="h-2 w-2 rounded-full bg-emerald-300" /> Imersão
          </div>

          <img src="/brand/logo-atendimento-inteligente@4x.png" alt="Atendimento Inteligente" width={1192} height={304} className="mt-5 h-auto w-[min(340px,72vw)] drop-shadow-[0_4px_12px_rgba(0,0,0,.45)]" draggable={false} />

          <p className="mt-5 max-w-xl text-lg font-medium leading-snug text-white/95 drop-shadow sm:text-xl">
            Entre na clínica, retire sua senha, seja chamado e descubra como a tecnologia organiza a jornada do paciente e a gestão do atendimento.
          </p>

          <ul className="mt-6 flex flex-wrap gap-2 text-[0.55rem] uppercase tracking-widest text-white/90" style={{ fontFamily: 'var(--font-pixel)' }}>
            {['Totem', 'Painel', 'Recepção', 'Consulta', 'Exames', 'Gestor'].map((t, i) => (
              <li key={t} className="border-2 border-sky-300/60 bg-[#0b3a7a]/80 px-2 py-1">{i + 1}. {t}</li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap items-center gap-6">
            <span className="inline-block">
              <button className="ts-play" onClick={go} onPointerEnter={uiHover} onFocus={uiHover} autoFocus>
                <span className="ts-arrow" aria-hidden><Icon name="playSolid" size={22} /></span>
                <span className="ts-label">Iniciar</span>
              </button>
            </span>
            <button onClick={() => { uiClick(); useGame.getState().showCredits() }} onPointerEnter={uiHover} className="border-2 border-white/60 bg-white/10 px-4 py-2 text-base font-bold uppercase tracking-widest text-white hover:bg-white/25">Créditos</button>
            <Link href="/" onPointerEnter={uiHover} className="border-2 border-white/60 bg-white/10 px-4 py-2 text-base font-bold uppercase tracking-widest text-white no-underline hover:bg-white/25">Voltar ao SuportHub</Link>
            <span className="hidden items-center gap-2 text-sm font-bold text-white/90 sm:flex">
              <kbd className="rounded border border-white/70 bg-white/15 px-2 py-0.5 text-xs backdrop-blur">ENTER</kbd> para começar
            </span>
          </div>
        </div>
      </main>

      <footer className="pointer-events-none absolute bottom-5 left-0 hidden items-end sm:flex px-6 text-[10px] font-bold uppercase tracking-[0.25em] text-white/80 sm:px-14 lg:px-24">
        <span>Simulação com dados fictícios · v0.1</span>
      </footer>

      {flash && <div className="ts-flash pointer-events-none absolute inset-0 z-30 bg-white" style={{ animation: 'tsFlash .45s ease-out both' }} />}
    </div>
  )
}
