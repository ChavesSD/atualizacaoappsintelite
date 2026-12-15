import { Canvas } from '@react-three/fiber'
import { OrbitControls, ContactShadows } from '@react-three/drei'
import { useState } from 'react'
import { BlockyCharacter as Character } from '../game/BlockyCharacter'
import { CHARACTERS } from '../game/characters'
import { useGame } from '../game/store'

export default function SelectScreen() {
  const { characterId, selectCharacter, start } = useGame()
  const [reduce, setReduce] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const def = CHARACTERS.find(c => c.id === characterId) ?? CHARACTERS[0]

  return (
    <main className="grid h-full grid-rows-[auto_1fr_auto] bg-gradient-to-b from-[#0b1c30] to-[#07121f]">
      <header className="px-4 pb-2 pt-14 text-center sm:pt-4">
        <h1 className="text-base font-black sm:text-lg">Escolha seu personagem</h1>
        <p className="text-sm text-slate-300">Arraste para girar e observar. Você será o paciente desta jornada.</p>
      </header>

      <div className="relative min-h-0">
        <Canvas dpr={[1, 1.5]} camera={{ position: [0, 1.3, 3.4], fov: 40 }}>
          <color attach="background" args={['#0b1c30']} />
          <ambientLight intensity={0.9} />
          <directionalLight position={[3, 5, 4]} intensity={1.6} castShadow />
          <Character key={def.id} def={def} />
          <ContactShadows position={[0, 0, 0]} opacity={0.5} scale={4} blur={2.4} />
          <mesh rotation-x={-Math.PI / 2} position={[0, -0.001, 0]}><circleGeometry args={[1.1, 48]} /><meshStandardMaterial color="#14375c" /></mesh>
          <OrbitControls target={[0, 0.95, 0]} enablePan={false} minDistance={2} maxDistance={5} minPolarAngle={0.6} maxPolarAngle={1.6} autoRotate={!reduce} autoRotateSpeed={2.2} />
        </Canvas>
        <div className="pointer-events-none absolute inset-x-0 bottom-2 text-center">
          <div className="text-lg font-bold">{def.name}</div>
          <div className="text-xs text-slate-300">{def.desc}</div>
        </div>
      </div>

      <footer className="p-4 pb-28">
        <div role="radiogroup" aria-label="Personagem" className="mx-auto grid max-w-3xl grid-cols-2 gap-2 sm:grid-cols-4"
          onKeyDown={e => {
            // Padrão WAI-ARIA de grupo de opções: setas movem a escolha; só a opção marcada entra na ordem de Tab.
            const i = CHARACTERS.findIndex(c => c.id === characterId)
            const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
            if (!step) return
            e.preventDefault()
            const next = CHARACTERS[(i + step + CHARACTERS.length) % CHARACTERS.length]!
            selectCharacter(next.id)
            requestAnimationFrame(() => document.getElementById(`char-${next.id}`)?.focus())
          }}>
          {CHARACTERS.map(c => (
            <button key={c.id} id={`char-${c.id}`} role="radio" aria-checked={c.id === characterId} tabIndex={c.id === characterId ? 0 : -1} onClick={() => selectCharacter(c.id)}
              className={`rounded-xl border-2 px-3 py-2 text-left text-sm transition ${c.id === characterId ? 'border-[#3F85C9] bg-[#3F85C9]/20' : 'border-white/15 hover:border-white/40'}`}>
              <div className="font-bold">{c.name}</div><div className="text-xs text-slate-300">{c.desc}</div>
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-4">
          <label className="flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={reduce} onChange={e => setReduce(e.target.checked)} /> Reduzir movimento da câmera</label>
          <button onClick={start} className="rounded-full bg-[#3F85C9] px-8 py-3 font-bold hover:bg-sky-500">CONFIRMAR PERSONAGEM E INICIAR JORNADA</button>
        </div>
      </footer>
    </main>
  )
}
