'use client'

import './game/textoSemWorker'
import { Canvas } from '@react-three/fiber'
import { lazy, Suspense, useEffect } from 'react'
import { World } from './game/Scene'
import { useGame } from './game/store'
import { interactables } from './game/world'
import { TotemUI } from './ui/TotemUI'
import { ReceptionUI } from './ui/ReceptionUI'
import { DoctorUI } from './ui/DoctorUI'
import { ExamUI } from './ui/ExamUI'
import { TechUI } from './ui/TechUI'
import { callView } from './game/callInfo'
import { EndScreen } from './ui/EndScreen'
import { NarrationOverlay } from './ui/NarrationUI'
import { TouchControls } from './ui/TouchControls'
import { TutorialUI } from './ui/TutorialUI'
import { PauseUI } from './ui/PauseUI'
import { isTouchDevice } from './game/input'
import { Icon } from '@/components/ui'

const touch = isTouchDevice()

const NarratedIntro = lazy(() => import('./ui/NarratedIntro'))
const SelectScreen = lazy(() => import('./ui/SelectScreen'))
const CreditsScreen = lazy(() => import('./ui/CreditsScreen'))
const TitleScreen = lazy(() => import('./ui/TitleScreen'))
const Dashboard = lazy(() => import('./ui/Dashboard'))

function Hud() {
  const { objective, nearby, ticket, ticketTaken, toast, calling, calls } = useGame()
  const cur = calls.at(-1)
  const mineCall = calling && ticket && cur?.ticketCode === ticket.code ? callView(cur) : null
  const seated = useGame(s => s.seated)
  const label = nearby === 'seat' && seated ? 'Levantar da cadeira' : interactables.find(i => i.id === nearby)?.label
  return (
    <>
      <div className="pointer-events-none absolute left-4 top-14 max-w-[calc(100%-2rem)] sm:top-4 sm:max-w-sm rounded-xl bg-black/55 px-4 py-3 backdrop-blur">
        <div className="text-[11px] font-bold tracking-widest text-sky-300">OBJETIVO ATUAL</div>
        <div className="text-sm">{objective}</div>
      </div>
      {ticket && ticketTaken && (
        <div className="pointer-events-none absolute right-4 top-16 w-36 border-4 border-slate-800 bg-white p-2 text-center text-slate-900 shadow-[6px_6px_0_rgba(0,0,0,0.45)]">
          <div className="text-[10px] font-bold tracking-widest text-slate-500">INTELITE · SUA SENHA</div>
          <div className="font-[family-name:var(--font-pixel)] text-2xl leading-tight">{ticket.code}</div>
          {mineCall ? <div className="animate-pulse bg-[#3F85C9] px-1 text-sm font-bold text-white">{mineCall.placeLabel} {mineCall.placeValue}</div> : <div className="text-sm text-slate-500">aguardando…</div>}
        </div>
      )}
      {ticket && !ticketTaken && <div className="pointer-events-none absolute right-4 top-16 flex max-w-xs animate-pulse items-center gap-2 bg-amber-300 px-3 py-2 text-sm font-bold text-slate-900"><Icon name="ticket" size={16} /> Senha {ticket.code} na bandeja do totem — pressione E perto dele</div>}
      {calling && <div className="pointer-events-none absolute left-1/2 top-4 flex -translate-x-1/2 animate-pulse items-center gap-2 rounded-full bg-[#2B6CB0] px-6 py-2 text-sm font-black"><Icon name="bell" size={16} /> SENHA {ticket?.code} CHAMADA</div>}
      {toast && <div className="pointer-events-none absolute left-1/2 top-20 -translate-x-1/2 rounded-lg bg-black/70 px-4 py-2 text-sm">{toast}</div>}
      {!touch && <div className="pointer-events-none absolute bottom-4 left-4 rounded-lg bg-black/45 px-3 py-2 text-xs text-slate-200">
        WASD mover · Shift correr · Q girar câmera · Mouse (arrastar) câmera · E interagir
      </div>}
      <button onClick={() => useGame.getState().openModal('pause')} aria-label="Pausar (ESC)" className="absolute left-4 top-48 grid h-11 w-11 place-items-center rounded-full bg-black/55 sm:top-36"><Icon name="pause" size={18} /></button>
      <button onClick={() => useGame.getState().openModal('tutorial')} aria-label="Ver controles" className="absolute left-4 top-36 grid h-11 w-11 sm:top-24 place-items-center rounded-full bg-black/55"><Icon name="help" size={18} /></button>
      {nearby && (
        <div className="pointer-events-none absolute bottom-44 left-1/2 flex -translate-x-1/2 items-center gap-4 border-4 border-slate-900 bg-white px-5 py-3 text-slate-900 shadow-[6px_6px_0_rgba(0,0,0,0.5)]">
          {touch ? (
            <span className="text-lg font-bold">TOQUE EM <b>E</b></span>
          ) : (
            <span className="grid h-16 w-16 animate-bounce place-items-center border-4 border-slate-900 bg-amber-300 font-[family-name:var(--font-pixel)] text-4xl leading-none shadow-[0_6px_0_#7a5a00,inset_0_-5px_0_rgba(0,0,0,0.18),inset_0_5px_0_rgba(255,255,255,0.55)]">E</span>
          )}
          <span className="text-xl font-bold leading-tight">INTERAGIR<br /><span className="font-normal text-slate-600">{label}</span></span>
        </div>
      )}
    </>
  )
}

export default function App() {
  return <><Screens /><NarrationOverlay /></>
}

function Screens() {
  const screen = useGame(s => s.screen)
  const modal = useGame(s => s.modal)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return
      const g = useGame.getState()
      if (g.screen !== 'play') return
      if (g.modal === 'pause') g.openModal(null)
      else if (!g.modal) g.openModal('pause')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  if (screen === 'intro') return <Suspense fallback={<div className="h-full bg-[#9fd5ff]" />}><TitleScreen /></Suspense>
  if (screen === 'narrated') return <Suspense fallback={null}><NarratedIntro /></Suspense>
  if (screen === 'select') return <Suspense fallback={<div className="p-8">Carregando…</div>}><SelectScreen /></Suspense>
  if (screen === 'end') return <EndScreen />
  if (screen === 'credits') return <Suspense fallback={null}><CreditsScreen /></Suspense>
  if (screen === 'dashboard') return <Suspense fallback={<div className="p-8">Carregando painel…</div>}><Dashboard /></Suspense>
  return (
    <div className="relative h-full">
      <Canvas dpr={touch ? [1, 1.25] : [1, 1.5]} camera={{ position: [0, 3, 12], fov: 55 }}>
        <World />
      </Canvas>
      <Hud />
      {touch && <TouchControls />}
      {modal === 'totem' && <TotemUI />}
      {modal === 'reception' && <ReceptionUI />}
      {modal === 'doctor' && <DoctorUI />}
      {modal === 'exam' && <ExamUI />}
      {modal === 'tech' && <TechUI />}
      {modal === 'tutorial' && <TutorialUI />}
      {modal === 'pause' && <PauseUI />}
    </div>
  )
}
