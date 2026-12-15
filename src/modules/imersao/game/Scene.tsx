import { useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useRef } from 'react'
import * as THREE from 'three'
import { blocked, camPos, seatPose, interactables, playerPos, spawn, totemPose, type InteractId } from './world'
import { useGame } from './store'
import { BlockyCharacter as Character } from './BlockyCharacter'
import { getCharacter } from './characters'
import { camInput, joy, keyCode, keys, resetInput } from './input'
import { interact } from './interaction'
import { Decor } from './Decor'
import { CafeCorner, ConsultFurniture, ExamFurniture, WcFurniture, ReceptionProps, WaitingChairs, WaitingProps } from './Furniture'
import { Totem3D } from './Totem3D'
import { Rooms } from './Rooms'
import { CeilingTv } from './CeilingTv'
import { callView } from './callInfo'
import { NextArrow } from './NextArrow'
import { Npcs } from './Npcs'
import { useSettings } from './settings'
import { Vox } from '../voxel/Vox'


function Totem() {
  const ticket = useGame(s => s.ticket)
  const taken = useGame(s => s.ticketTaken)
  const calls = useGame(s => s.calls)
  const cur = calls.at(-1)
  const mine = !!cur && cur.ticketCode === ticket?.code
  return (
    <group position={[totemPose.x, 0, totemPose.z]} rotation-y={totemPose.ry}>
      <Totem3D ticket={ticket} taken={taken} call={mine ? callView(cur) : null} callKey={mine ? calls.length : 0} />
    </group>
  )
}

/** `cutaway`: sem a parede sul e sem o jogador (usado como maquete na tela inicial). */
export function Clinic({ cutaway = false }: { cutaway?: boolean }) {
  return (
    <group>
      <Vox p={[0, -0.05, 0]} s={[24, 0.1, 16]} t="tile" />
      <Vox p={[0, 1.6, -8.1]} s={[24, 3.2, 0.2]} t="panel" />
      {!cutaway && <Vox p={[0, 1.6, 8.15]} s={[24, 3.2, 0.2]} t="panel" />}
      <Vox p={[-12.1, 1.6, 0]} s={[0.2, 3.2, 16]} t="panel" />
      <Vox p={[12.1, 1.6, 0]} s={[0.2, 3.2, 16]} t="panel" />
      {/* balcão da recepção */}
      <Vox p={[5, 0.55, -4]} s={[5, 1.1, 1]} t="wool" c="#3F85C9" />
      {/* mesa do Consultório 02 (as paredes e portas das salas estão em Rooms) */}
      <Vox p={[-10.5, 0.4, -5.6]} s={[2, 0.8, 0.9]} t="planks" />
      <Rooms />
      <Totem />
      <CeilingTv />
      {!cutaway && <NextArrow />}
      <Decor />
      <WaitingChairs />
      <ReceptionProps />
      <WaitingProps />
      <ConsultFurniture />
      <ExamFurniture />
      <WcFurniture />
      <CafeCorner />
      <Npcs />
      {interactables.filter(i => i.id !== 'tech').map(i => (
        <mesh key={i.id} position={[i.x, 0.03, i.z]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[1.4, 1.4]} />
          <meshBasicMaterial color="#3F85C9" transparent opacity={0.45} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

function Player() {
  const ref = useRef<THREE.Group>(null)
  const { camera } = useThree()
  const yaw = useRef(0)
  const setNearby = useGame(s => s.setNearby)
  const modal = useGame(s => s.modal)
  const def = getCharacter(useGame(s => s.characterId))
  const speedRef = useRef(0)
  const seated = useGame(s => s.seated)
  const wasSeated = useRef(false)
  const modalRef = useRef(modal)
  modalRef.current = modal

  useEffect(() => {
    resetInput() // começa parado, sem teclas "presas" do jogo anterior
    const down = (e: KeyboardEvent) => {
      const c = keyCode(e)
      if (c.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
      keys[c] = true
      if (c === 'KeyE' && !e.repeat) interact() // segurar a tecla não deve alternar sentar/levantar
    }
    const up = (e: KeyboardEvent) => { keys[keyCode(e)] = false }
    const blur = () => resetInput()
    window.addEventListener('blur', blur)
    const move = (e: MouseEvent) => { if (e.buttons & 1) yaw.current -= e.movementX * 0.005 * (useSettings.getState().reduceMotion ? 0.5 : 1) }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('mousemove', move)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('mousemove', move); window.removeEventListener('blur', blur); resetInput() }
  }, [])

  useFrame((_, dt) => {
    const g = ref.current
    if (!g) return
    const isSeated = useGame.getState().seated
    // ao levantar (por E ou por movimento), volta para a frente da cadeira: nunca fica preso dentro dela
    if (wasSeated.current && !isSeated) { g.position.x = seatPose.standX; g.position.z = seatPose.standZ }
    wasSeated.current = isSeated
    if (isSeated) {
      // sentado na cadeira: fica parado de frente para a TV; qualquer movimento levanta
      g.position.x = seatPose.x; g.position.z = seatPose.z; g.rotation.y = Math.PI
      speedRef.current = 0
      const mv = Math.abs((keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + joy.y) + Math.abs((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x)
      if (mv > 0.3 && !modalRef.current) useGame.getState().stand()
    } else if (modalRef.current) speedRef.current = 0
    if (!modalRef.current && !useGame.getState().seated) {
      const run = keys.ShiftLeft || joy.run
      const f = Math.max(-1, Math.min(1, (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + joy.y))
      const r = Math.max(-1, Math.min(1, (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x))
      const mag = Math.min(1, Math.hypot(f, r))
      const speed = (run ? 5 : 2.8) * mag * dt
      if (keys.KeyQ) yaw.current += dt * 1.5 * (useSettings.getState().reduceMotion ? 0.5 : 1)
      const sens = useSettings.getState().reduceMotion ? 0.5 : 1
      yaw.current += camInput.dYaw * sens
      camInput.dYaw = 0
      speedRef.current = mag > 0.05 ? (run ? 2 : 1) : 0
      if (mag > 0.05) {
        const dir = new THREE.Vector3(r, 0, -f).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw.current)
        const nx = g.position.x + dir.x * speed
        const nz = g.position.z + dir.z * speed
        if (!blocked(nx, g.position.z)) g.position.x = nx
        if (!blocked(g.position.x, nz)) g.position.z = nz
        g.rotation.y = Math.atan2(dir.x, dir.z)
      }
    }
    const off = new THREE.Vector3(0, 2.6, 4.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw.current)
    const target = g.position.clone().add(off)
    if (useSettings.getState().reduceMotion) camera.position.copy(target)
    else camera.position.lerp(target, 1 - Math.pow(0.001, dt))
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -11.5, 11.5)
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -7.5, 7.8)
    camera.position.y = Math.min(camera.position.y, 2.9)
    camera.lookAt(g.position.x, g.position.y + 1.2, g.position.z)
    playerPos.x = g.position.x; playerPos.z = g.position.z
    camPos.x = camera.position.x; camPos.z = camera.position.z

    let near: InteractId | null = null
    for (const i of interactables) if (Math.hypot(g.position.x - i.x, g.position.z - i.z) < i.radius) { near = i.id; break }
    setNearby(near)
    if (process.env.NODE_ENV !== 'production') {
      const w = window as unknown as { __pos: unknown; __tp: (x: number, z: number) => void; __yaw: (v: number) => void }
      w.__pos = { x: g.position.x, z: g.position.z, yaw: yaw.current }
      w.__tp = (x, z) => { g.position.x = x; g.position.z = z }
      w.__yaw = v => { yaw.current = v }
    }
  })

  return (
    <group ref={ref} position={[spawn.x, 0, spawn.z]}>
      <Character def={def} speedRef={speedRef} sitting={seated} />
    </group>
  )
}

export function World() {
  return (
    <>
      <color attach="background" args={['#9fd2ff']} />
      <Suspense fallback={null}>
        <Clinic />
      </Suspense>
      <Player />
    </>
  )
}
