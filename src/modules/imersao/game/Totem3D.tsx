import { useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { Ticket } from '../core/types'
import { defaultConfig } from '../core/config'
import { BlobShadow, Vox } from '../voxel/Vox'
import type { CallView } from './callInfo'

/**
 * Totem de autoatendimento Intelite em blocos (estilo Minecraft): base, coluna e cabeça inclinada com a tela real do app,
 * janela de saída da senha e caixa traseira. A tela mostra a captura real do aplicativo e, ao emitir a senha, a tela de
 * senha com o código; uma senha de papel sai pela janela. Origem no centro da coluna; frente em +z. Altura ≈ 1,5 m.
 */
const COL_H = 0.8
const SW = 0.3, SH = 0.53

function makePrintScreen(img: HTMLImageElement | undefined, code: string, label: string, color: string) {
  const c = document.createElement('canvas')
  c.width = 498; c.height = 886
  const g = c.getContext('2d')!
  if (img) g.drawImage(img, 0, 0, c.width, c.height)
  else { g.fillStyle = color; g.fillRect(0, 0, c.width, c.height) }
  g.fillStyle = color
  g.fillRect(80, 255, 340, 175)
  g.fillStyle = '#fff'; g.textAlign = 'center'
  g.font = '800 120px system-ui, Arial, sans-serif'
  g.fillText(code, c.width / 2, 365)
  g.font = '800 24px system-ui, Arial, sans-serif'
  g.fillText(label.toUpperCase(), c.width / 2, 415)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Tela do totem em repouso: a captura real, com as letras trocadas para A (comum) e P (preferencial). */
function makeIdleScreen(img: HTMLImageElement | undefined): THREE.Texture | null {
  if (!img || !img.width) return null
  const c = document.createElement('canvas')
  c.width = img.width; c.height = img.height
  const g = c.getContext('2d')!
  g.drawImage(img, 0, 0)
  const s = img.width / 996
  const box = (y: number, letter: string, color: string) => {
    g.fillStyle = '#ffffff'; g.fillRect(78 * s, y * s, 170 * s, 170 * s)
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = `800 ${130 * s}px system-ui, Arial, sans-serif`
    g.fillText(letter, 163 * s, (y + 88) * s)
  }
  box(652, 'A', '#3F85C9'); box(1119, 'P', '#093963')
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

function makePaper(code: string, label: string, at: number) {
  const c = document.createElement('canvas')
  c.width = 200; c.height = 225
  const g = c.getContext('2d')!
  g.fillStyle = '#fdfdfc'; g.fillRect(0, 0, 200, 225)
  g.fillStyle = '#14171f'; g.textAlign = 'center'
  g.font = '700 13px "Courier New", monospace'
  g.fillText('INTELITE', 100, 24)
  g.font = '800 13px "Courier New", monospace'
  g.fillText(label.toUpperCase().slice(0, 20), 100, 58)
  g.font = '900 64px "Courier New", monospace'
  g.fillText(code, 100, 128)
  const d = new Date(at)
  g.font = '700 12px "Courier New", monospace'
  g.fillText(`${d.toLocaleDateString('pt-BR')} ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`, 100, 160)
  g.fillText('Acompanhe pelo celular', 100, 205)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.magFilter = THREE.NearestFilter
  return t
}

export function Totem3D({ ticket, taken = false, call, callKey = 0 }: { ticket?: Ticket; taken?: boolean; call?: CallView | null; callKey?: number }) {
  const [idleTex, printImg, logo] = useTexture(['/app-screens/totem-tela.png', '/app-screens/totem-impressao.png', '/brand/logo-intelite.webp']) as THREE.Texture[]
  const [showPrint, setShowPrint] = useState(false)
  const [showCall, setShowCall] = useState(false)
  const paper = useRef<THREE.Group>(null)
  const paperMesh = useRef<THREE.Mesh>(null)
  const st = useRef({ t: 99 })

  idleTex.colorSpace = THREE.SRGBColorSpace
  const cat = ticket && defaultConfig.categories.find(c => c.id === ticket.categoryId)
  const printTex = useMemo(
    () => (ticket && cat ? makePrintScreen(printImg.image as HTMLImageElement | undefined, ticket.code, cat.label, cat.color) : null),
    [ticket, cat, printImg],
  )
  const callTex = useMemo(
    () => (call ? makePrintScreen(printImg.image as HTMLImageElement | undefined, call.code, `${call.placeLabel} ${call.placeValue}`, '#1f7a8c') : null),
    [call, printImg],
  )
  const idleLettered = useMemo(() => makeIdleScreen(idleTex.image as HTMLImageElement | undefined), [idleTex])
  const paperTex = useMemo(() => (ticket && cat ? makePaper(ticket.code, cat.label, ticket.issuedAt) : null), [ticket, cat])

  useEffect(() => {
    if (!ticket) return
    st.current.t = 0
    setShowPrint(true)
    const t = setTimeout(() => setShowPrint(false), 6500)
    return () => clearTimeout(t)
  }, [ticket])

  useEffect(() => {
    if (!callKey) return
    setShowCall(true)
    const t = setTimeout(() => setShowCall(false), 9000)
    return () => clearTimeout(t)
  }, [callKey])

  useFrame((_, dt) => {
    const g = paper.current
    const m = paperMesh.current
    if (!g || !m) return
    st.current.t += dt
    // a senha impressa fica na bandeja até o jogador pegar
    if (!ticket || taken) { g.visible = false; return }
    g.visible = true
    const p = Math.min(1, st.current.t / 1.1)
    const e = 1 - Math.pow(1 - p, 3)
    m.scale.y = 0.06 + 0.94 * e
    g.rotation.x = -1.2 + 0.7 * e
  })

  const screenMap = showCall && callTex ? callTex : ticket && showPrint && printTex ? printTex : idleLettered ?? idleTex
  const headTop = COL_H + 0.045
  return (
    <group scale={0.95}>
      <BlobShadow p={[0, 0, -0.1]} w={0.7} d={0.9} a={0.3} />
      {/* base em L e coluna */}
      <Vox p={[0, 0.03, -0.2]} s={[0.46, 0.06, 0.62]} t="panel" c="#eef0f3" />
      <Vox p={[0, 0.03 + COL_H / 2, 0]} s={[0.4, COL_H, 0.12]} t="panel" c="#f4f6f8" />
      {/* caixa traseira com ventilação */}
      <Vox p={[0, 0.5, -0.12]} s={[0.24, 0.4, 0.14]} t="metal" c="#dfe3e8" />
      {/* janela de saída da senha */}
      <Vox p={[0, COL_H - 0.14, 0.065]} s={[0.12, 0.05, 0.02]} t="solid" c="#15181d" />
      <Vox p={[0, COL_H - 0.14, 0.078]} s={[0.1, 0.03, 0.02]} t="solid" c="#000000" />
      {/* logo */}
      <mesh position={[0, 0.34, 0.063]}><planeGeometry args={[0.2, 0.2 * 0.37]} /><meshBasicMaterial map={logo} transparent color="#16233f" /></mesh>
      {/* senha de papel */}
      <group ref={paper} position={[0, COL_H - 0.165, 0.08]} rotation-x={-1.2} visible={false}>
        <mesh ref={paperMesh} scale-y={0.06}>
          <planeGeometry args={[0.2, 0.23]} onUpdate={g => g.translate(0, -0.115, 0)} />
          <meshBasicMaterial map={paperTex} side={THREE.DoubleSide} transparent />
          {/* contorno amarelo: chama a atenção enquanto a senha não foi retirada */}
          <mesh position={[0, -0.115, -0.004]}><planeGeometry args={[0.23, 0.26]} /><meshBasicMaterial color="#ffd23f" side={THREE.DoubleSide} /></mesh>
        </mesh>
      </group>
      {/* cabeça inclinada com a tela */}
      <group position={[0, headTop, 0.06]} rotation-x={-0.3}>
        <Vox p={[0, 0.38, -0.05]} s={[0.4, 0.78, 0.12]} t="panel" c="#f4f6f8" />
        <Vox p={[0, 0.4, 0.015]} s={[SW + 0.04, SH + 0.04, 0.02]} t="solid" c="#15181d" />
        <mesh position={[0, 0.4, 0.028]}><planeGeometry args={[SW, SH]} /><meshBasicMaterial map={screenMap} toneMapped={false} /></mesh>
        <Vox p={[0, 0.72, 0.015]} s={[0.28, 0.025, 0.02]} t="solid" c="#7fb5ff" glow />
      </group>
    </group>
  )
}
