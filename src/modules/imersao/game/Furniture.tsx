import { Text } from '@react-three/drei'
import { Vox, type V3 } from '../voxel/Vox'

/** Mobiliário da clínica em blocos texturizados (estilo Minecraft). Pixel = 1/16 m. */

/** Cadeira de espera: assento, encosto, braços e pernas de metal. Frente em -z. */
export function Chair({ position, color = '#1b4f9c', ry = 0 }: { position: V3; color?: string; ry?: number }) {
  return (
    <group position={position} rotation-y={ry}>
      <Vox p={[0, 0.55, 0]} s={[0.56, 0.1, 0.54]} t="wool" c={color} />
      <Vox p={[0, 0.88, 0.25]} s={[0.56, 0.5, 0.1]} t="wool" c={color} />
      {[-0.3, 0.3].map(x => <Vox key={x} p={[x, 0.72, 0.03]} s={[0.07, 0.08, 0.42]} t="metal" c="#4a5568" />)}
      {[-0.22, 0.22].flatMap(x => [-0.2, 0.22].map(z => <Vox key={`${x}${z}`} p={[x, 0.25, z]} s={[0.07, 0.5, 0.07]} t="metal" />))}
    </group>
  )
}

export function WaitingChairs() {
  const xs = [-3, -2, -1, 0]
  return <group>{[4.5, 6.5].flatMap(z => xs.map(x => <Chair key={`${x}-${z}`} position={[x, 0, z]} />))}</group>
}

function Monitor({ p, ry = 0, glow = '#3d7cc9' }: { p: V3; ry?: number; glow?: string }) {
  return (
    <group position={p} rotation-y={ry}>
      <Vox p={[0, 0.2, 0]} s={[0.52, 0.34, 0.05]} t="solid" c="#15181d" />
      <Vox p={[0, 0.2, 0.03]} s={[0.46, 0.28, 0.02]} t="solid" c={glow} glow />
      <Vox p={[0, 0.03, -0.02]} s={[0.07, 0.07, 0.07]} t="metal" />
      <Vox p={[0, 0.005, 0]} s={[0.22, 0.02, 0.16]} t="metal" />
    </group>
  )
}

/** Itens sobre o balcão da recepção (x 2.5..7.5, z -4.5..-3.5; atendimento pelo lado +z): dois guichês. */
export function ReceptionProps() {
  return (
    <group>
      <Vox p={[5, 0.12, -3.47]} s={[5, 0.06, 0.04]} t="solid" c="#7fc4ff" glow />
      {/* divisória entre os guichês */}
      <Vox p={[5, 1.4, -4.0]} s={[0.06, 0.55, 0.9]} t="glass" c="#bfe3f7" />
      {[{ x: 3.75, n: 1, ry: 0.15 }, { x: 6.25, n: 2, ry: -0.15 }].map(g => (
        <group key={g.n}>
          <Monitor p={[g.x, 1.16, -4.1]} ry={g.ry} />
          <Vox p={[g.x, 1.17, -3.85]} s={[0.36, 0.03, 0.14]} t="metal" />
          <Vox p={[g.x + 0.5, 1.19, -3.8]} s={[0.12, 0.08, 0.12]} t="metal" c="#e7c14b" />
          <Vox p={[g.x - 0.55, 1.18, -3.95]} s={[0.24, 0.05, 0.18]} t="wool" c="#e8f1fa" />
          <Chair position={[g.x, 0, -5.55]} color="#2d333b" ry={Math.PI} />
          {/* placa pendurada do guichê */}
          <group position={[g.x, 2.1, -3.62]}>
            <Vox p={[0, 0.35, 0]} s={[0.04, 1.0, 0.04]} t="metal" c="#59616d" />
            <Vox p={[0, 0, 0]} s={[1.3, 0.42, 0.06]} t="solid" c="#0b2f55" />
            <Vox p={[0, 0, 0.035]} s={[1.22, 0.34, 0.02]} t="solid" c="#3F85C9" glow />
            <Text position={[0, 0, 0.05]} fontSize={0.2} color="#ffffff">{`GUICHÊ ${g.n}`}</Text>
          </group>
        </group>
      ))}
      <group position={[2.85, 1.34, -3.62]}>
        <Vox p={[0, 0, 0]} s={[0.5, 0.36, 0.04]} t="wool" />
        <Text position={[0, 0, 0.03]} fontSize={0.05} color="#093963" maxWidth={0.44} textAlign="center">{'Atendimento\npreferencial'}</Text>
      </group>
    </group>
  )
}

/** Mesa de centro com revistas, relógio e TV na sala de espera. */
export function WaitingProps() {
  return (
    <group>
      <group position={[-5.2, 0, 5.6]}>
        <Vox p={[0, 0.45, 0]} s={[0.9, 0.08, 0.6]} t="planks" />
        {[[-0.38, -0.24], [0.38, -0.24], [-0.38, 0.24], [0.38, 0.24]].map(([x, z]) => <Vox key={`${x}${z}`} p={[x, 0.2, z]} s={[0.08, 0.4, 0.08]} t="log_side" />)}
        {[['#e07a5f', 0], ['#3d405b', 0.03], ['#81b29a', 0.06]].map(([c, dy], i) => <Vox key={String(c)} p={[-0.2 + i * 0.2, 0.5 + Number(dy), 0]} s={[0.26, 0.03, 0.2]} t="wool" c={String(c)} ry={i * 0.5} />)}
      </group>
      <group position={[0, 2.5, 7.95]} rotation-y={Math.PI}>
        <Vox p={[0, 0, 0]} s={[0.5, 0.5, 0.05]} t="wool" />
        <Vox p={[0, 0.06, 0.03]} s={[0.05, 0.14, 0.02]} t="solid" c="#111" glow />
        <Vox p={[-0.05, 0, 0.03]} s={[0.12, 0.05, 0.02]} t="solid" c="#111" glow />
      </group>
      <group position={[-2, 2.0, 7.93]} rotation-y={Math.PI}>
        <Vox p={[0, 0, 0]} s={[1.5, 0.86, 0.06]} t="solid" c="#15181d" />
        <Vox p={[0, 0, 0.04]} s={[1.4, 0.76, 0.02]} t="solid" c="#0b2f55" glow />
        <Text position={[0, 0.05, 0.06]} fontSize={0.12} color="#ffffff">Atendimento Inteligente</Text>
        <Text position={[0, -0.12, 0.06]} fontSize={0.06} color="#7fc4ff">Intelite Tecnologia</Text>
      </group>
    </group>
  )
}

function Cabinet({ p, ry = 0, w = 1.4, h = 2.0 }: { p: V3; ry?: number; w?: number; h?: number }) {
  const doors = Math.max(2, Math.round(w / 0.5))
  return (
    <group position={p} rotation-y={ry}>
      <Vox p={[0, h / 2, 0]} s={[0.44, h, w]} t="panel" c="#dfe7ee" />
      {Array.from({ length: doors }, (_, i) => {
        const z = -w / 2 + (w / doors) * (i + 0.5)
        return (
          <group key={i}>
            <Vox p={[0.23, h * 0.64, z]} s={[0.02, h * 0.5, w / doors - 0.06]} t="glass" />
            <Vox p={[0.23, h * 0.18, z]} s={[0.02, h * 0.28, w / doors - 0.06]} t="metal" c="#cdd8e2" />
            <Vox p={[0.25, h * 0.42, z + 0.12]} s={[0.03, 0.12, 0.03]} t="metal" />
          </group>
        )
      })}
    </group>
  )
}

function Bed({ p, ry = 0 }: { p: V3; ry?: number }) {
  return (
    <group position={p} rotation-y={ry}>
      <Vox p={[0, 0.55, 0]} s={[0.8, 0.14, 1.9]} t="wool" c="#2f6fb0" />
      <Vox p={[0, 0.65, 0]} s={[0.74, 0.08, 1.84]} t="wool" />
      <Vox p={[0, 0.74, -0.7]} s={[0.5, 0.12, 0.3]} t="wool" c="#ffffff" />
      <Vox p={[0, 0.27, 0]} s={[0.14, 0.54, 0.14]} t="metal" />
      <Vox p={[0, 0.03, 0]} s={[0.7, 0.06, 0.9]} t="metal" c="#59616d" />
    </group>
  )
}

/** Consultório 02 (sala fechada x -12..-8.6, z -8..-2.6; porta na parede leste). Mesa em (-10.5,-5.6); doutor em (-10.5,-6.6). */
export function ConsultFurniture() {
  return (
    <group>
      <Bed p={[-10.9, 0, -3.3]} ry={Math.PI / 2} />
      <Cabinet p={[-11.72, 0, -7.0]} />
      <Chair position={[-10.1, 0, -4.55]} color="#0E8A7D" />
      <Monitor p={[-10.3, 0.8, -5.7]} />
      <Chair position={[-10.5, 0, -7.2]} color="#2d333b" ry={Math.PI} />
      <Vox p={[-9.0, 0.2, -3.0]} s={[0.3, 0.4, 0.3]} t="metal" c="#9aa5b1" />
      <Vox p={[-9.2, 1.2, -7.9]} s={[0.12, 0.22, 0.1]} t="wool" />
      <group position={[-9.2, 1.7, -7.93]}>
        <Vox p={[0, 0, 0]} s={[0.7, 0.9, 0.04]} t="wool" c="#f4efe6" />
        <Vox p={[0, 0.05, 0.03]} s={[0.16, 0.5, 0.02]} t="wool" c="#d97b66" />
        <Vox p={[0, 0.34, 0.03]} s={[0.16, 0.16, 0.02]} t="wool" c="#d97b66" />
      </group>
    </group>
  )
}

/** Sala de exames (fechada, x -12..-8.6, z -2.6..2.4, ao lado do consultório; porta na parede leste). Maca em (-10.4,1.1); técnico em (-10.4,1.95). */
export function ExamFurniture() {
  return (
    <group>
      <Cabinet p={[-11.72, 0, -1.4]} />
      <group position={[-10.3, 0, -2.2]} rotation-y={Math.PI}>
        <Vox p={[0, 0.45, 0]} s={[0.9, 0.9, 0.5]} t="panel" c="#c9d5df" />
        <Vox p={[0, 1.15, -0.1]} s={[0.5, 0.34, 0.05]} t="solid" c="#15181d" rx={-0.2} />
        <Vox p={[0, 1.15, -0.07]} s={[0.44, 0.28, 0.02]} t="solid" c="#14a597" glow rx={-0.2} />
        {[-0.35, 0.35].map(x => <Vox key={x} p={[x, 0.05, 0]} s={[0.1, 0.1, 0.1]} t="asphalt" c="#222" />)}
      </group>
      <Bed p={[-10.4, 0, 1.1]} ry={Math.PI / 2} />
      <group position={[-9.3, 0, 1.2]}>
        <Vox p={[0, 0.5, 0]} s={[0.4, 0.07, 0.4]} t="wool" c="#0E8A7D" />
        <Vox p={[0, 0.25, 0]} s={[0.07, 0.5, 0.07]} t="metal" />
        <Vox p={[0, 0.02, 0]} s={[0.32, 0.04, 0.32]} t="metal" />
      </group>
      <group position={[-11.4, 0, 0.2]} rotation-y={Math.PI / 2}>
        <Vox p={[0, 0.8, 0]} s={[0.05, 1.6, 0.05]} t="metal" />
        <Vox p={[0, 0.03, 0]} s={[0.36, 0.06, 0.36]} t="metal" c="#59616d" />
        <Vox p={[-0.35, 1.62, 0]} s={[0.7, 0.05, 0.05]} t="metal" rz={0.4} />
        <Vox p={[-0.7, 1.5, 0]} s={[0.34, 0.14, 0.34]} t="wool" />
        <Vox p={[-0.7, 1.42, 0]} s={[0.14, 0.05, 0.14]} t="solid" c="#fff8e1" glow />
      </group>
      <group position={[-9.1, 0, 1.9]}>
        <Vox p={[0, 0.9, 0]} s={[0.05, 1.8, 0.05]} t="metal" />
        <Vox p={[0, 1.8, 0]} s={[0.4, 0.05, 0.05]} t="metal" />
        <Vox p={[0.12, 1.62, 0]} s={[0.12, 0.22, 0.08]} t="glass" c="#cfe6f5" />
        <Vox p={[0, 0.03, 0]} s={[0.36, 0.06, 0.36]} t="metal" />
      </group>
    </group>
  )
}

/** Banheiro acessível (x 8.4..12, z -8..-3.2; porta na parede sul): vaso com barras de apoio, pia com espelho, lixeira. */
export function WcFurniture() {
  return (
    <group>
      <Vox p={[10.2, 0.02, -5.6]} s={[3.4, 0.04, 4.6]} t="tile" c="#d8e6f2" />
      {/* vaso sanitário */}
      <group position={[11.45, 0, -7.4]}>
        <Vox p={[0, 0.2, 0.05]} s={[0.4, 0.4, 0.55]} t="concrete" c="#ffffff" />
        <Vox p={[0, 0.7, -0.22]} s={[0.4, 0.5, 0.18]} t="concrete" c="#ffffff" />
        <Vox p={[0, 0.42, 0.05]} s={[0.34, 0.04, 0.46]} t="concrete" c="#e7eef5" />
        {/* barras de apoio */}
        <Vox p={[-0.5, 0.85, -0.2]} s={[0.04, 0.04, 0.8]} t="metal" />
        <Vox p={[0.45, 0.85, -0.2]} s={[0.04, 0.04, 0.8]} t="metal" />
      </group>
      {/* pia com espelho */}
      <group position={[9.3, 0, -7.65]}>
        <Vox p={[0, 0.8, 0]} s={[1.4, 0.08, 0.55]} t="concrete" c="#f4f6f8" />
        <Vox p={[0, 0.4, 0]} s={[1.3, 0.8, 0.5]} t="planks" />
        <Vox p={[0, 0.86, 0.02]} s={[0.4, 0.04, 0.34]} t="concrete" c="#cfe0ee" />
        <Vox p={[0, 0.98, -0.18]} s={[0.04, 0.2, 0.04]} t="metal" />
        <Vox p={[0, 1.7, -0.27]} s={[1.0, 0.8, 0.03]} t="glass" c="#dff3ff" />
      </group>
      <Vox p={[8.7, 0.25, -6.2]} s={[0.3, 0.5, 0.3]} t="metal" c="#9aa5b1" />
      <Text position={[10.2, 2.0, -7.9]} fontSize={0.2} color="#093963">Banheiro acessível</Text>
    </group>
  )
}

/** Cantinho do café: aparador organizado com garrafa de café, jarra de água, copos, açúcar e biscoitos. Contra a parede sul. */
export function CafeCorner() {
  return (
    <group position={[-9.6, 0, 7.6]} rotation-y={Math.PI}>
      <Vox p={[0, 0.45, 0]} s={[2.6, 0.9, 0.55]} t="planks" />
      <Vox p={[0, 0.93, 0]} s={[2.7, 0.06, 0.6]} t="concrete" c="#f4f6f8" />
      {/* garrafa térmica de café */}
      <Vox p={[-0.9, 1.2, 0]} s={[0.26, 0.48, 0.26]} t="metal" c="#c0392b" />
      <Vox p={[-0.9, 1.47, 0]} s={[0.2, 0.06, 0.2]} t="solid" c="#2b3138" />
      {/* jarra de água */}
      <Vox p={[-0.45, 1.2, 0]} s={[0.26, 0.48, 0.26]} t="glass" c="#bfe3f7" />
      <Vox p={[-0.45, 1.12, 0]} s={[0.22, 0.3, 0.22]} t="water" />
      {/* copos */}
      {[0, 1, 2, 3].map(i => <Vox key={i} p={[0.0 + i * 0.12, 1.02, 0.1]} s={[0.08, 0.1, 0.08]} t="concrete" c="#ffffff" />)}
      {/* açúcar e adoçante */}
      <Vox p={[0.55, 1.0, -0.12]} s={[0.14, 0.06, 0.14]} t="concrete" c="#fbfbfb" />
      <Vox p={[0.75, 1.0, -0.12]} s={[0.14, 0.06, 0.14]} t="concrete" c="#8ec5e8" />
      {/* biscoitos em prato */}
      <Vox p={[1.0, 0.98, 0.0]} s={[0.4, 0.03, 0.4]} t="concrete" c="#ffffff" />
      {[[0.9, 0.9], [1.1, 0.9], [1.0, 1.05]].map(([x, y], i) => <Vox key={i} p={[x, y, 0.0]} s={[0.12, 0.04, 0.12]} t="sandstone" c="#e0b777" />)}
      {/* placa */}
      <Text position={[0, 1.9, -0.28]} fontSize={0.2} color="#093963">CAFÉ · ÁGUA · BISCOITOS</Text>
    </group>
  )
}

/** Moldura de porta de vidro com puxadores (entrada e saída). */
export function DoorFrame({ position, rotationY = Math.PI }: { position: V3; rotationY?: number }) {
  return (
    <group position={position} rotation-y={rotationY}>
      <Vox p={[-0.85, 1.1, 0]} s={[0.1, 2.25, 0.16]} t="metal" />
      <Vox p={[0.85, 1.1, 0]} s={[0.1, 2.25, 0.16]} t="metal" />
      <Vox p={[0, 2.25, 0]} s={[1.8, 0.1, 0.16]} t="metal" />
      <Vox p={[0, 1.1, 0.01]} s={[0.04, 2.15, 0.12]} t="metal" />
      {[-0.1, 0.1].map(x => <Vox key={x} p={[x, 1.05, 0.08]} s={[0.04, 0.5, 0.04]} t="metal" c="#59616d" />)}
    </group>
  )
}
