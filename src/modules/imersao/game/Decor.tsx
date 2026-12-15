import { Text, useTexture } from '@react-three/drei'
import { Vox, type V3 } from '../voxel/Vox'
import { DoorFrame } from './Furniture'

/** Caixa de cor sólida (lã/concreto tingido). `e` = brilho próprio (luzes e vidros iluminados). */
const Box = ({ p, s, c, e }: { p: V3; s: V3; c: string; e?: string }) => (e ? <Vox p={p} s={s} t="solid" c={e} glow /> : <Vox p={p} s={s} t="concrete" c={c} />)

function Zone({ x, z, w, d, c }: { x: number; z: number; w: number; d: number; c: string }) {
  return <Vox p={[x, 0.02, z]} s={[w, 0.04, d]} t="tile" c={c} />
}

function Plant({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Vox p={[0, 0.25, 0]} s={[0.46, 0.5, 0.46]} t="brick" />
      <Vox p={[0, 0.85, 0]} s={[0.8, 0.7, 0.8]} t="leaves" />
      <Vox p={[0.05, 1.35, 0]} s={[0.5, 0.4, 0.5]} t="leaves" />
    </group>
  )
}

function Window({ p, ry }: { p: V3; ry: number }) {
  return (
    <group position={p} rotation-y={ry}>
      <Vox p={[0, 0, 0]} s={[2.4, 1.4, 0.08]} t="glass" />
      <Vox p={[0, 0, 0.02]} s={[0.07, 1.4, 0.07]} t="metal" />
      <Vox p={[0, 0, 0.02]} s={[2.4, 0.07, 0.07]} t="metal" />
    </group>
  )
}

function LogoWall() {
  const tex = useTexture('/brand/logo-intelite.webp')
  const img = tex.image as { width: number; height: number } | undefined
  const aspect = img ? img.width / img.height : 3
  const h = 0.55
  return (
    <group position={[5, 2.3, -7.95]}>
      <Box p={[0, 0, -0.02]} s={[h * aspect + 0.5, h + 0.3, 0.05]} c="#093963" />
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[h * aspect, h]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} />
      </mesh>
    </group>
  )
}

/** Ambientação: zonas de piso, janelas, luzes, plantas, sinalização e identidade Intelite. */
export function Decor() {
  return (
    <group>
      {/* zonas do piso */}
      <Zone x={-2} z={5.6} w={8} d={4.8} c="#c9d9e8" />
      <Zone x={-10.3} z={-5.3} w={3.2} d={5} c="#ecdfcb" />
      <Zone x={-10.3} z={-0.1} w={3.2} d={4.8} c="#d3ece8" />
      <Zone x={-9.6} z={7} w={3} d={2} c="#f0e2cc" />
      <Zone x={5} z={-2.6} w={6} d={3.2} c="#d5e2ee" />
      <Zone x={-1.3} z={0.4} w={0.5} d={13} c="#b8cadb" />
      {/* rodapé escuro */}
      <Box p={[0, 0.12, -7.97]} s={[24, 0.24, 0.05]} c="#093963" />
      <Box p={[-11.97, 0.12, 0]} s={[0.05, 0.24, 16]} c="#093963" />
      <Box p={[11.97, 0.12, 0]} s={[0.05, 0.24, 16]} c="#093963" />
      {/* janelas */}
      <Window p={[11.95, 1.9, 0.2]} ry={-Math.PI / 2} />
      <Window p={[11.95, 1.9, 7.0]} ry={-Math.PI / 2} />
      <Window p={[-11.95, 1.9, 4.6]} ry={Math.PI / 2} />
      {/* luminárias de teto (emissivas, sem custo de luz real) */}
      {[-8, -3, 2, 7].flatMap(x => [-4, 2, 6].map(z => <Box key={`l${x}${z}`} p={[x, 3.15, z]} s={[1.6, 0.05, 0.35]} c="#ffffff" e="#fff6d8" />))}
      {/* plantas */}
      <Plant x={-11.3} z={4.8} />
      <Plant x={7.0} z={7.3} />
      <Plant x={-8.3} z={-7.3} />
      <Plant x={11.3} z={1.4} />
      {/* bebedouro */}
      <Box p={[-6, 0.55, -7.5]} s={[0.4, 1.1, 0.4]} c="#dfe6ec" />
      <Box p={[-6, 1.2, -7.5]} s={[0.3, 0.3, 0.3]} c="#9ad0ee" e="#5fb4e6" />
      {/* identidade e sinalização */}
      {/* parede de destaque atrás da recepção e balcão com tampo */}
      <Box p={[5, 1.6, -7.96]} s={[5.8, 3.2, 0.04]} c="#0b2f55" />
      <Box p={[5, 1.13, -4]} s={[5.2, 0.06, 1.12]} c="#f4f6f8" />
      <LogoWall />
      <Text position={[5, 2.85, -7.9]} fontSize={0.28} color="#ffffff">RECEPÇÃO</Text>
      {/* placa pendurada sobre o totem, voltada para a entrada */}
      <group position={[4.6, 2.75, 4.0]} rotation-y={-0.38}>
        <Box p={[-0.7, 0.2, 0]} s={[0.04, 0.5, 0.04]} c="#59616d" />
        <Box p={[0.7, 0.2, 0]} s={[0.04, 0.5, 0.04]} c="#59616d" />
        <Box p={[0, 0, 0]} s={[1.7, 0.4, 0.06]} c="#093963" />
        <Text position={[0, 0, 0.04]} fontSize={0.17} color="#ffffff">AUTOATENDIMENTO</Text>
      </group>
      <Text position={[-2, 2.6, 8]} rotation-y={Math.PI} fontSize={0.28} color="#093963">SALA DE ESPERA</Text>
      <Text position={[3, 2.5, 7.95]} rotation-y={Math.PI} fontSize={0.25} color="#093963">ENTRADA</Text>
      {/* porta de entrada */}
      <Box p={[3, 1.1, 8.04]} s={[1.6, 2.2, 0.05]} c="#a8d4ee" e="#6bb6e3" />
      <DoorFrame position={[3, 0, 7.98]} />
      {/* porta de saída (parede leste, aberta e bem visível) */}
      <Box p={[12.04, 1.1, 4.6]} s={[0.05, 2.2, 1.6]} c="#a8d4ee" e="#6bb6e3" />
      <DoorFrame position={[11.98, 0, 4.6]} rotationY={-Math.PI / 2} />
      <Text position={[11.9, 2.7, 4.6]} rotation-y={-Math.PI / 2} fontSize={0.28} color="#0b7a3b">SAÍDA</Text>
      <Zone x={11} z={4.6} w={2} d={2.2} c="#cfe9d6" />
      {/* cartaz de orientação */}
      <Box p={[-11.9, 1.7, 3.6]} s={[0.04, 0.9, 0.7]} c="#ffffff" />
      <Text position={[-11.86, 1.7, 3.6]} rotation-y={Math.PI / 2} fontSize={0.09} color="#093963" maxWidth={0.6} textAlign="center">{'Retire sua senha\nno totem'}</Text>
    </group>
  )
}
