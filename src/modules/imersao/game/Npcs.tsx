import { Billboard, Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import type { Group } from 'three'
import { BlockyCharacter as Character } from './BlockyCharacter'
import { getCharacter, type CharacterDef } from './characters'
import { useGame } from './store'
import { techPos } from './world'

const v = (id: CharacterDef['id'], o: Partial<CharacterDef>): CharacterDef => ({ ...getCharacter(id), ...o })

const patientA = v('idosa', { shirt: '#c98fa0', hair: '#cfcfcf' })
const patientB = v('homem', { shirt: '#8a7f58', hair: '#1f1a17', skin: '#b98260' })
const patientC = v('mulher', { shirt: '#4d8f7a', hair: '#5b3a21', skin: '#e0b08c' })
const receptionist = v('mulher', { shirt: '#0E8A7D', hair: '#1f1a17', skin: '#d9a77f' })
const receptionist2 = v('homem', { shirt: '#0E8A7D', hair: '#2a1b16', skin: '#c58c6a' })
const jl = v('homem', { shirt: '#7b838e', pants: '#1f2a44', logo: true, hair: '#2a1b16', skin: '#c58c6a', glasses: true })
const doctor = v('homem', { shirt: '#f5f7fa', pants: '#33415c', hair: '#6b6b6b', glasses: true, height: 1.02, coat: true, longSleeves: true })
const nurse = v('mulher', { shirt: '#5bb4b0', pants: '#4a8f8c', hair: '#3b2a20', height: 0.96, longSleeves: false })
const technician = v('homem', { shirt: '#7aa7d6', pants: '#33415c', hair: '#2a1b16', skin: '#c58c6a' })
const visitorA = v('idoso', { shirt: '#8d6f5a', hair: '#d9d9d9', cane: false })
const visitorB = v('mulher', { shirt: '#a0556f', hair: '#2a1b16', skin: '#c58c6a' })

/**
 * Balão de fala 100% 3D (texto troika sobre uma placa branca que sempre olha para a câmera). Não usa elementos do DOM:
 * evita os erros de desmontagem do Html do drei ao trocar de tela e custa menos.
 */
function Tag({ text, y, w = 1.5, bg = '#ffffff', fg = '#1e293b', size = 0.11, bold = false }: { text: string; y: number; w?: number; bg?: string; fg?: string; size?: number; bold?: boolean }) {
  const cols = Math.max(8, Math.floor((w - 0.14) / (size * 0.5)))
  const lines = Math.max(1, Math.ceil(text.length / cols))
  const h = lines * size * 1.3 + 0.12
  return (
    <Billboard position={[0, y, 0]}>
      <mesh position={[0, 0, -0.01]} renderOrder={20}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color={bg} depthTest={false} transparent />
      </mesh>
      <Text fontSize={size} maxWidth={w - 0.14} textAlign="center" anchorX="center" anchorY="middle" color={fg} renderOrder={21} fontWeight={bold ? 700 : 400}
        material-depthTest={false} lineHeight={1.2}>{text}</Text>
    </Billboard>
  )
}

/** Fala em balão acima do NPC. */
function Bubble({ text }: { text: string | null }) {
  if (!text) return null
  return <Tag text={text} y={2.3} w={Math.min(1.7, 0.5 + text.length * 0.035)} />
}

/** Alterna falas contextuais de tempos em tempos. */
function useChatter(lines: string[], period: number, offset: number) {
  const [i, setI] = useState<number | null>(null)
  useEffect(() => {
    let hide: ReturnType<typeof setTimeout>
    let n = 0
    const first = setTimeout(function tick() {
      setI(n++ % lines.length)
      hide = setTimeout(() => setI(null), 4200)
      timer = setTimeout(tick, period)
    }, offset)
    let timer: ReturnType<typeof setTimeout>
    return () => { clearTimeout(first); clearTimeout(timer); clearTimeout(hide) }
  }, [lines, period, offset])
  return i === null ? null : lines[i]
}

/** Reage quando o painel chama uma senha (evento real da simulação). */
function useCallReaction(react: (code: string, mine: boolean, sectorId: string) => string | null) {
  const calls = useGame(s => s.calls)
  const ticket = useGame(s => s.ticket)
  const [text, setText] = useState<string | null>(null)
  const seen = useRef(0)
  useEffect(() => {
    if (calls.length === 0) { seen.current = 0; return }
    if (calls.length <= seen.current) return
    seen.current = calls.length
    const c = calls.at(-1)!
    const t = react(c.ticketCode, c.ticketCode === ticket?.code, c.sectorId)
    if (!t) return
    const show = setTimeout(() => setText(t), 900)
    const hide = setTimeout(() => setText(null), 5000)
    return () => { clearTimeout(show); clearTimeout(hide) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calls.length])
  return text
}

function SeatedPatient({ def, pos, idle, offset, onCall }: { def: CharacterDef; pos: [number, number, number]; idle: string[]; offset: number; onCall: (code: string, mine: boolean, sectorId: string) => string | null }) {
  const chat = useChatter(idle, 19000, offset)
  const reaction = useCallReaction(onCall)
  return (
    <group position={pos} rotation-y={Math.PI}>
      <Character def={def} sitting />
      <Bubble text={reaction ?? chat} />
    </group>
  )
}

/** Atendente do guichê: fala em voz alta quando chama uma senha no seu guichê. */
function Receptionist({ def, pos, sector, idle, offset }: { def: CharacterDef; pos: [number, number, number]; sector: 'recepcao' | 'recepcao2'; idle: string[]; offset: number }) {
  const chat = useChatter(idle, 21000, offset)
  const reaction = useCallReaction((code, _m, s) => (s === sector ? `Senha ${code}, ${sector === 'recepcao' ? 'guichê 1' : 'guichê 2'}!` : null))
  return (
    <group position={pos}>
      <Character def={def} />
      <Bubble text={reaction ?? (chat || null)} />
    </group>
  )
}

function Standing({ def, pos, rot = 0, idle, offset }: { def: CharacterDef; pos: [number, number, number]; rot?: number; idle?: string[]; offset?: number }) {
  const chat = useChatter(idle ?? [''], 21000, offset ?? 6000)
  return (
    <group position={pos} rotation-y={rot}>
      <Character def={def} />
      {idle && <Bubble text={chat || null} />}
    </group>
  )
}

/** Caminha entre pontos, com pausas. Passa pelo corredor livre (sem colisão com mobiliário). */
function Walker({ def, points, speed = 1.1, idle }: { def: CharacterDef; points: [number, number][]; speed?: number; idle?: string[] }) {
  const ref = useRef<Group>(null)
  const speedRef = useRef(0)
  const idx = useRef(1)
  const wait = useRef(2)
  const chat = useChatter(idle ?? [''], 17000, 9000)
  useFrame((_, dt) => {
    const g = ref.current
    if (!g) return
    if (wait.current > 0) { wait.current -= dt; speedRef.current = 0; return }
    const [tx, tz] = points[idx.current]
    const dx = tx - g.position.x
    const dz = tz - g.position.z
    const d = Math.hypot(dx, dz)
    if (d < 0.1) { idx.current = (idx.current + 1) % points.length; wait.current = 3 + Math.random() * 3; speedRef.current = 0; return }
    g.position.x += (dx / d) * speed * dt
    g.position.z += (dz / d) * speed * dt
    g.rotation.y = Math.atan2(dx, dz)
    speedRef.current = 1
  })
  return (
    <group ref={ref} position={[points[0][0], 0, points[0][1]]}>
      <Character def={def} speedRef={speedRef} />
      {idle && <Bubble text={chat || null} />}
    </group>
  )
}

/** JL, técnico da Intelite: anda pelo ambiente (parando de tempos em tempos) e cumprimenta quando o jogador chega perto. */
const JL_ROUTE: [number, number][] = [[0.8, 1.8], [4.5, 2.4], [7.6, 1.2], [3.5, 0.3], [-4.5, 1.2], [-6.8, 2.4], [-3.0, 2.8]]
function Technician() {
  const nearby = useGame(s => s.nearby)
  const [hi, setHi] = useState(false)
  const ref = useRef<Group>(null)
  const speedRef = useRef(0)
  const idx = useRef(1)
  const wait = useRef(1)
  useEffect(() => {
    if (nearby !== 'tech') return
    setHi(true)
    const t = setTimeout(() => setHi(false), 5200)
    return () => clearTimeout(t)
  }, [nearby])
  useFrame((_, dt) => {
    const g = ref.current
    if (!g) return
    techPos.x = g.position.x
    techPos.z = g.position.z
    if (process.env.NODE_ENV !== 'production') (window as unknown as { __tech: unknown }).__tech = { x: g.position.x, z: g.position.z }
    // para enquanto o jogador está conversando com ele
    if (useGame.getState().nearby === 'tech' || useGame.getState().modal === 'tech') { speedRef.current = 0; return }
    if (wait.current > 0) { wait.current -= dt; speedRef.current = 0; return }
    const [tx, tz] = JL_ROUTE[idx.current]
    const dx = tx - g.position.x
    const dz = tz - g.position.z
    const d = Math.hypot(dx, dz)
    if (d < 0.1) { idx.current = (idx.current + 1) % JL_ROUTE.length; wait.current = 2.5 + Math.random() * 3; speedRef.current = 0; return }
    g.position.x += (dx / d) * 0.9 * dt
    g.position.z += (dz / d) * 0.9 * dt
    g.rotation.y = Math.atan2(dx, dz)
    speedRef.current = 1
  })
  return (
    <group ref={ref} position={[JL_ROUTE[0][0], 0, JL_ROUTE[0][1]]}>
      <Character def={jl} speedRef={speedRef} />
      <Tag text="JL · Técnico Intelite" y={2.05} w={1.55} bg="#093963" fg="#ffffff" size={0.085} bold />
      {hi && <Tag text="Oi, meu nome é JL, sou técnico da Intelite. No que posso ajudar?" y={2.55} w={1.8} />}
    </group>
  )
}

export function Npcs() {
  return (
    <group>
      {/* sala de espera: pacientes sentados olhando para o painel */}
      <SeatedPatient def={patientA} pos={[-3, 0, 4.5]} offset={4000}
        idle={['Hoje a clínica está bem organizada.', 'Gostei de poder pegar a senha sozinha.']}
        onCall={(c, mine) => (mine ? 'Parece que chamaram a senha daquele moço!' : `Chamaram a ${c}. Ainda não é a minha.`)} />
      <SeatedPatient def={patientB} pos={[-1, 0, 4.5]} offset={11000}
        idle={['Ainda bem que dá para acompanhar pelo painel.', 'Tomara que não demore.']}
        onCall={(c) => `Senha ${c}... a minha é depois.`} />
      <SeatedPatient def={patientC} pos={[-2, 0, 6.5]} offset={7500}
        idle={['Mais fácil do que ficar em fila.', 'O painel chama pelo nome e pela voz.']}
        onCall={(_, mine) => (mine ? 'Boa sorte na consulta!' : null)} />

      {/* equipe */}
      <Receptionist def={receptionist} pos={[3.75, 0, -4.9]} sector="recepcao" idle={['Bem-vindo à nossa clínica!', 'Posso ajudar com o cadastro.']} offset={8000} />
      <Receptionist def={receptionist2} pos={[6.25, 0, -4.9]} sector="recepcao2" idle={['Documento e cartão do convênio, por favor.', 'Próximo, por favor!']} offset={13000} />
      <Technician />
      <Standing def={doctor} pos={[-10.5, 0, -6.6]} />
      <Standing def={technician} pos={[-10.4, 0, 1.95]} rot={Math.PI} />

      {/* duas pessoas conversando */}
      <Standing def={visitorA} pos={[-7.1, 0, 6.3]} rot={Math.PI / 2} idle={['E o seu retorno, como está?', 'Vim só acompanhar minha esposa.']} offset={5000} />
      <Standing def={visitorB} pos={[-6.1, 0, 6.3]} rot={-Math.PI / 2} idle={['Que bom! Já faz tempo que não nos vemos.']} offset={12000} />

      {/* enfermeira circulando pelo corredor */}
      <Walker def={nurse} points={[[-6.5, -0.9], [6, -0.9], [6, 0.3], [-6.5, 0.3]]} idle={['Com licença!', 'Bom dia!']} />
    </group>
  )
}
