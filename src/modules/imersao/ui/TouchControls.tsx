import { useEffect, useRef } from 'react'
import { camInput, joy } from '../game/input'
import { interact } from '../game/interaction'
import { interactables } from '../game/world'
import { useGame } from '../game/store'

const R = 56 // raio do joystick (px)

/** Joystick virtual (esquerda), arrasto de câmera (direita) e botão de interação. */
export function TouchControls() {
  const nearby = useGame(s => s.nearby)
  const modal = useGame(s => s.modal)
  const knob = useRef<HTMLDivElement>(null)
  const base = useRef<HTMLDivElement>(null)
  const joyId = useRef<number | null>(null)
  const camId = useRef<{ id: number; x: number } | null>(null)

  useEffect(() => () => { joy.x = 0; joy.y = 0; joy.run = false }, [])
  useEffect(() => { if (modal) { joy.x = 0; joy.y = 0; if (knob.current) knob.current.style.transform = 'translate(0,0)' } }, [modal])

  const setJoy = (e: React.PointerEvent) => {
    const b = base.current!.getBoundingClientRect()
    let dx = e.clientX - (b.left + b.width / 2)
    let dy = e.clientY - (b.top + b.height / 2)
    const d = Math.hypot(dx, dy)
    if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R }
    joy.x = dx / R
    joy.y = -dy / R
    joy.run = d > R * 0.95
    if (knob.current) knob.current.style.transform = `translate(${dx}px, ${dy}px)`
  }
  const endJoy = () => { joyId.current = null; joy.x = 0; joy.y = 0; joy.run = false; if (knob.current) knob.current.style.transform = 'translate(0,0)' }

  if (modal) return null
  const label = interactables.find(i => i.id === nearby)?.label

  return (
    <div className="pointer-events-none absolute inset-0 z-10 select-none" style={{ touchAction: 'none' }}>
      {/* área de câmera: metade direita da tela */}
      <div className="pointer-events-auto absolute inset-y-0 right-0 w-1/2" style={{ touchAction: 'none' }}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); camId.current = { id: e.pointerId, x: e.clientX } }}
        onPointerMove={e => { const c = camId.current; if (c && c.id === e.pointerId) { camInput.dYaw -= (e.clientX - c.x) * 0.008; c.x = e.clientX } }}
        onPointerUp={() => { camId.current = null }} onPointerCancel={() => { camId.current = null }} />

      {/* joystick */}
      <div ref={base} role="application" aria-label="Joystick de movimento"
        className="pointer-events-auto absolute bottom-6 left-6 grid h-32 w-32 place-items-center rounded-full border-2 border-white/40 bg-black/30 backdrop-blur-sm"
        style={{ touchAction: 'none' }}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); joyId.current = e.pointerId; setJoy(e) }}
        onPointerMove={e => { if (joyId.current === e.pointerId) setJoy(e) }}
        onPointerUp={endJoy} onPointerCancel={endJoy}>
        <div ref={knob} className="h-14 w-14 rounded-full bg-white/70 shadow-lg" />
      </div>

      {/* interagir */}
      <button onClick={interact} aria-label={label ? `Interagir: ${label}` : 'Interagir'}
        className={`pointer-events-auto absolute bottom-8 right-6 grid h-20 w-20 place-items-center rounded-full text-xl font-black shadow-xl transition ${nearby ? 'scale-100 bg-white text-slate-900' : 'scale-90 bg-white/30 text-white/70'}`}>
        E
      </button>
    </div>
  )
}
