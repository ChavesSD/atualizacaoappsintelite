import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { Vox } from '../voxel/Vox'
import { useGame } from './store'

/** Próximo destino do jogador: seta amarela flutuando sobre o local (x, z, altura da ponta). */
const SPOTS = {
  totem: { x: 4.6, z: 4.0, y: 2.05 },
  espera: { x: 0, z: 4.5, y: 1.9 },
  recepcao: { x: 5, z: -2.9, y: 2.75 },
  consultorio: { x: -10.5, z: -4.4, y: 2.1 },
  exames: { x: -10.3, z: -0.4, y: 2.1 },
  saida: { x: 11, z: 4.6, y: 2.3 },
} as const

function useTarget(): (typeof SPOTS)[keyof typeof SPOTS] | null {
  const calling = useGame(s => s.calling)
  const taken = useGame(s => s.ticketTaken)
  const events = useGame(s => s.events)
  const seated = useGame(s => s.seated)
  const status = events.at(-1)?.status ?? 'arrived'
  if (calling === 'recepcao') return SPOTS.recepcao
  if (calling === 'consultorio2') return SPOTS.consultorio
  if (calling === 'coleta' || calling === 'complementar' || calling === 'exames') return SPOTS.exames
  if (seated) return null // já está aguardando sentado
  switch (status) {
    case 'arrived': return SPOTS.totem
    case 'ticket_issued':
    case 'waiting_reception': return taken ? SPOTS.espera : SPOTS.totem
    case 'in_reception': return SPOTS.recepcao
    case 'waiting_doctor':
    case 'waiting_exam':
    case 'waiting_service': return SPOTS.espera
    case 'in_consultation': return SPOTS.consultorio
    case 'in_exam':
    case 'in_service': return SPOTS.exames
    case 'discharged': return SPOTS.saida
    default: return null
  }
}

export function NextArrow() {
  const target = useTarget()
  const modal = useGame(s => s.modal)
  const g = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!g.current) return
    const t = clock.elapsedTime
    g.current.position.y = Math.sin(t * 3.2) * 0.1
    g.current.rotation.y = t * 1.4
  })
  if (!target || modal) return null
  return (
    <group position={[target.x, target.y, target.z]}>
      <group ref={g}>
        {/* seta apontando para baixo, em blocos */}
        <Vox p={[0, 0.05, 0]} s={[0.1, 0.1, 0.1]} t="solid" c="#ffd23f" glow />
        <Vox p={[0, 0.15, 0]} s={[0.3, 0.1, 0.3]} t="solid" c="#ffd23f" glow />
        <Vox p={[0, 0.25, 0]} s={[0.5, 0.1, 0.5]} t="solid" c="#ffd23f" glow />
        <Vox p={[0, 0.5, 0]} s={[0.2, 0.4, 0.2]} t="solid" c="#ffb400" glow />
      </group>
      {/* marca no chão */}
      <mesh position={[0, -target.y + 0.04, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[1.2, 1.2]} />
        <meshBasicMaterial color="#ffd23f" transparent opacity={0.35} depthWrite={false} />
      </mesh>
    </group>
  )
}
