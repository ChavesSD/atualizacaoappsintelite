import { Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { Vox, type V3 } from '../voxel/Vox'
import { camPos, playerPos, rooms, type Room, type Side } from './world'

const H = 3.2 // pé-direito
const DOOR_H = 2.4 // porta alta e larga
const T = 0.2
const LOW = 0.3 // altura relativa das paredes quando o jogador (ou a câmera) está na sala: corte, como em jogos de construção

/** Trecho de parede maciço entre u0 e u1. */
function Seg({ axisZ, fixed, u0, u1 }: { axisZ: boolean; fixed: number; u0: number; u1: number }) {
  const len = u1 - u0
  const mid = (u0 + u1) / 2
  return <Vox p={axisZ ? [fixed, H / 2, mid] : [mid, H / 2, fixed]} s={axisZ ? [T, H, len] : [len, H, T]} t="panel" c="#e7eef5" />
}

/** Moldura da porta: batentes + verga acima do vão. */
function DoorFrame({ axisZ, fixed, lo, hi, color }: { axisZ: boolean; fixed: number; lo: number; hi: number; color: string }) {
  const mid = (lo + hi) / 2
  const w = hi - lo
  const pos = (u: number, y: number): V3 => (axisZ ? [fixed, y, u] : [u, y, fixed])
  const sz = (len: number, h: number): V3 => (axisZ ? [T + 0.06, h, len] : [len, h, T + 0.06])
  return (
    <group>
      <Vox p={pos(mid, DOOR_H + (H - DOOR_H) / 2)} s={sz(w + 0.2, H - DOOR_H)} t="panel" c="#e7eef5" />
      <Vox p={pos(lo - 0.05, DOOR_H / 2)} s={sz(0.1, DOOR_H)} t="metal" c={color} />
      <Vox p={pos(hi + 0.05, DOOR_H / 2)} s={sz(0.1, DOOR_H)} t="metal" c={color} />
      <Vox p={pos(mid, DOOR_H - 0.05)} s={sz(w + 0.2, 0.1)} t="metal" c={color} />
    </group>
  )
}

/** Folha da porta (maciça, de madeira) com dobradiça na ponta `lo`; abre para fora quando o jogador chega perto. */
function DoorLeaf({ axisZ, fixed, lo, hi, color }: { axisZ: boolean; fixed: number; lo: number; hi: number; color: string }) {
  const g = useRef<THREE.Group>(null)
  const open = useRef(0)
  const w = hi - lo - 0.04
  const mid = (lo + hi) / 2
  useFrame((_, dt) => {
    const d = axisZ ? Math.hypot(playerPos.x - fixed, playerPos.z - mid) : Math.hypot(playerPos.x - mid, playerPos.z - fixed)
    const want = d < 2.1 ? 1 : 0
    open.current += (want - open.current) * Math.min(1, dt * 6)
    if (g.current) g.current.rotation.y = open.current * 1.55 * (axisZ ? 1 : -1)
  })
  const hinge: V3 = axisZ ? [fixed, 0, lo + 0.02] : [lo + 0.02, 0, fixed]
  const c: V3 = axisZ ? [0, DOOR_H / 2 - 0.05, w / 2] : [w / 2, DOOR_H / 2 - 0.05, 0]
  const s: V3 = axisZ ? [0.07, DOOR_H - 0.1, w] : [w, DOOR_H - 0.1, 0.07]
  const knob = (side: number): V3 => (axisZ ? [side * 0.06, 1.0, w - 0.18] : [w - 0.18, 1.0, side * 0.06])
  return (
    <group position={hinge}>
      <group ref={g}>
        <Vox p={c} s={s} t="planks" c={color} />
        <Vox p={knob(1)} s={[0.05, 0.05, 0.05]} t="metal" c="#e7c14b" />
        <Vox p={knob(-1)} s={[0.05, 0.05, 0.05]} t="metal" c="#e7c14b" />
      </group>
    </group>
  )
}

const sideInfo = (r: Room, side: Side) => {
  const axisZ = side === 'e' || side === 'w'
  const fixed = side === 'e' ? r.x1 : side === 'w' ? r.x0 : side === 's' ? r.z1 : r.z0
  const [a, b] = axisZ ? [r.z0, r.z1] : [r.x0, r.x1]
  return { axisZ, fixed, a, b }
}

const inside = (r: Room, x: number, z: number, m = 0.3) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m

function RoomWalls({ r }: { r: Room }) {
  const wallsRef = useRef<THREE.Group>(null)
  const midX = (r.x0 + r.x1) / 2
  const ds = r.door.side
  const di = sideInfo(r, ds)
  const doorMid = (r.door.lo + r.door.hi) / 2
  // placa fora da porta (do lado de quem chega)
  const out: { p: V3; ry: number } =
    ds === 'e' ? { p: [r.x1 + 0.14, 2.75, doorMid], ry: Math.PI / 2 }
    : ds === 'w' ? { p: [r.x0 - 0.14, 2.75, doorMid], ry: -Math.PI / 2 }
    : ds === 's' ? { p: [doorMid, 2.75, r.z1 + 0.14], ry: 0 }
    : { p: [doorMid, 2.75, r.z0 - 0.14], ry: Math.PI }

  // paredes baixas (corte) enquanto o jogador ou a câmera estão dentro da sala: nada bloqueia a visão
  useFrame((_, dt) => {
    const g = wallsRef.current
    if (!g) return
    const want = inside(r, playerPos.x, playerPos.z) || inside(r, camPos.x, camPos.z, 0) ? LOW : 1
    g.scale.y += (want - g.scale.y) * Math.min(1, dt * 8)
  })

  return (
    <group>
      <group ref={wallsRef}>
        {r.walls.map(side => {
          const w = sideInfo(r, side)
          const spans = side === ds ? [[w.a, r.door.lo], [r.door.hi, w.b]] : [[w.a, w.b]]
          return <group key={side}>{spans.map(([u0, u1]) => <Seg key={u0} axisZ={w.axisZ} fixed={w.fixed} u0={u0} u1={u1} />)}</group>
        })}
      </group>
      <DoorFrame axisZ={di.axisZ} fixed={di.fixed} lo={r.door.lo} hi={r.door.hi} color={r.color} />
      <DoorLeaf axisZ={di.axisZ} fixed={di.fixed} lo={r.door.lo} hi={r.door.hi} color={r.id === 'wc' ? '#9fb0bf' : r.id === 'exam' ? '#9fd8cf' : '#a9c4e6'} />
      <Text position={out.p} rotation-y={out.ry} fontSize={0.22} color={r.color}>{r.label}</Text>
      {r.id === 'consult' && <Text position={[midX, 2.6, r.z0 + 0.12]} fontSize={0.26} color={r.color}>{r.label}</Text>}
    </group>
  )
}

/** Consultório 02, sala de exames (lado a lado) e banheiro: paredes maciças, portas de madeira que abrem e placas. */
export function Rooms() {
  return <group>{rooms.map(r => <RoomWalls key={r.id} r={r} />)}</group>
}
