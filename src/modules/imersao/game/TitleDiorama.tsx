import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Vox, type V3 } from '../voxel/Vox'
import { Clinic } from './Scene'

/**
 * Fundo da tela inicial: maquete da clínica "cortada" (sem a parede da frente) sobre uma ilha flutuante de blocos,
 * girando devagar. Mostra o que o jogador vai viver (recepção, espera, salas), custa pouco (uma cena pequena, sem trânsito
 * nem vegetação) e deixa o texto do menu legível sobre um céu limpo.
 */
function Island() {
  return (
    <group>
      <Vox p={[0, -0.55, 0]} s={[30, 0.9, 22]} t={{ top: 'grass_top', side: 'dirt' }} />
      <Vox p={[0, -1.5, 0]} s={[26, 1, 18]} t="dirt" />
      <Vox p={[0, -2.5, 0]} s={[19, 1, 13]} t="stone" />
      <Vox p={[0, -3.5, 0]} s={[12, 1, 8]} t="stone" c="#cfd3d7" />
      <Vox p={[0, -4.5, 0]} s={[6, 1, 4]} t="stone" c="#aab0b6" />
      {/* calçada ao redor da clínica */}
      <Vox p={[0, -0.04, 0]} s={[26, 0.06, 18]} t="stone" c="#d5d9dd" />
    </group>
  )
}

function Clouds() {
  const g = useRef<THREE.Group>(null)
  const clouds = useMemo<{ p: V3; s: V3 }[]>(() => [
    { p: [-30, 9, -10], s: [9, 1.4, 4] }, { p: [28, 12, -18], s: [11, 1.6, 4.5] }, { p: [-22, 14, 14], s: [7, 1.2, 3.5] }, { p: [34, 7, 12], s: [8, 1.3, 4] }, { p: [4, 17, -26], s: [12, 1.6, 5] },
  ], [])
  useFrame(({ clock }) => { if (g.current) g.current.position.x = Math.sin(clock.elapsedTime * 0.05) * 4 })
  return <group ref={g}>{clouds.map((c, i) => <Vox key={i} p={c.p} s={c.s} t="cloud" opacity={0.92} />)}</group>
}

function Rig() {
  const { camera, size } = useThree()
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const a = Math.sin(t * 0.1) * 0.32 + 0.12
    camera.position.set(Math.sin(a) * 35, 24 + Math.sin(t * 0.17) * 0.8, Math.cos(a) * 35)
    camera.lookAt(0, 0.4, 0)
    // a maquete ocupa só a área livre à direita do painel do menu: ajusta o zoom e o deslocamento à largura da janela
    const cam = camera as THREE.PerspectiveCamera
    if (size.width > 700) {
      const free = THREE.MathUtils.clamp((size.width - 600) / size.width, 0.3, 0.75)
      cam.zoom = Math.min(1.1, free / 0.76)
      cam.setViewOffset(size.width, size.height, -size.width * (0.5 - free / 2), 0, size.width, size.height)
    } else { cam.zoom = 1; cam.clearViewOffset() }
  })
  return null
}

export default function TitleDiorama({ onReady }: { onReady?: () => void }) {
  const done = useRef(false)
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 24, 35], fov: 34 }} gl={{ alpha: true, antialias: false }} style={{ background: 'transparent' }}
      onCreated={() => { if (!done.current) { done.current = true; onReady?.() } }}>
      <Suspense fallback={null}>
        <Island />
        <Clinic cutaway />
        <Clouds />
      </Suspense>
      <Rig />
    </Canvas>
  )
}
