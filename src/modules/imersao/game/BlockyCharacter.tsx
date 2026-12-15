import { useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { Group } from 'three'
import { pixelTexture } from '../voxel/textures'
import { BlobShadow, FACE_SHADE, Vox } from '../voxel/Vox'
import type { CharacterDef } from './characters'

/**
 * Personagem no estilo Minecraft: cabeça 8×8×8, tronco 8×12×4, braços e pernas 4×12×4 (3 de largura nos de silhueta fina),
 * 32 pixels de altura (≈1,75 m). A "skin" de cada parte é pixel art gerada por código a partir da definição do personagem
 * (rosto com olhos, cabelo, óculos, camisa, calça e sapatos), com filtro nearest e brilho fixo por face.
 */
const K = 1.75 / 32 // metros por pixel
type Rgb = string

function shade(hex: string, f: number): string {
  const c = new THREE.Color(hex).multiplyScalar(f)
  return `#${c.getHexString()}`
}

/** Pinta um canvas w×h pixel a pixel. */
function paint(w: number, h: number, fn: (px: (x: number, y: number, c: Rgb) => void, rnd: () => number) => void, seed: number): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  let s = seed >>> 0 || 1
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
  fn((x, y, col) => { if (x >= 0 && y >= 0 && x < w && y < h) { g.fillStyle = col; g.fillRect(x, y, 1, 1) } }, rnd)
  return c
}

const fill = (px: (x: number, y: number, c: Rgb) => void, w: number, h: number, base: Rgb, rnd: () => number, v = 0.04) => {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px(x, y, shade(base, 1 + (rnd() - 0.5) * 2 * v))
}

function materials(front: HTMLCanvasElement, back: HTMLCanvasElement, left: HTMLCanvasElement, right: HTMLCanvasElement, top: HTMLCanvasElement, bottom: HTMLCanvasElement) {
  const m = (c: HTMLCanvasElement, f: number) => new THREE.MeshBasicMaterial({ map: pixelTexture(c), color: new THREE.Color(f, f, f) })
  // ordem do BoxGeometry: +x, -x, +y, -y, +z (frente), -z (costas)
  return [m(left, FACE_SHADE[0]), m(right, FACE_SHADE[1]), m(top, FACE_SHADE[2]), m(bottom, FACE_SHADE[3]), m(front, FACE_SHADE[4]), m(back, FACE_SHADE[5])]
}

function buildSkin(def: CharacterDef) {
  const f = def.build === 'f'
  const long = def.longSleeves ?? def.stoop > 0
  const armW = f ? 3 : 4
  const seed = [...def.id + def.shirt + def.skin].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 11)
  const hairC = def.hair
  const eyeC = '#16181d'
  const style = def.hairStyle

  // cabeça
  const front = paint(8, 8, (px, r) => {
    fill(px, 8, 8, def.skin, r, 0.03)
    if (style !== 'bald') {
      for (let x = 0; x < 8; x++) { px(x, 0, shade(hairC, 0.95 + r() * 0.1)); px(x, 1, shade(hairC, 0.95 + r() * 0.1)) }
      px(0, 2, hairC); px(7, 2, hairC); if (style === 'short') { px(1, 2, hairC); px(6, 2, hairC) }
      if (style === 'long') for (let y = 3; y < 8; y++) { px(0, y, hairC); px(7, y, hairC) }
    } else { px(0, 3, hairC); px(7, 3, hairC); px(0, 4, hairC); px(7, 4, hairC) }
    px(1, 3, shade(hairC, 0.8)); px(2, 3, shade(hairC, 0.8)); px(5, 3, shade(hairC, 0.8)); px(6, 3, shade(hairC, 0.8))
    px(1, 4, '#ffffff'); px(2, 4, eyeC); px(5, 4, eyeC); px(6, 4, '#ffffff')
    px(3, 5, shade(def.skin, 0.88)); px(4, 5, shade(def.skin, 0.88))
    const mouth = f ? '#b4414d' : '#8f4a44'
    px(3, 6, mouth); px(4, 6, mouth)
    if (def.id === 'idoso') for (let x = 2; x < 6; x++) px(x, 5, shade(hairC, 0.95))
    if (def.glasses) { for (const x of [0, 3, 4, 7]) px(x, 4, '#26272c'); for (const x of [1, 2, 5, 6]) px(x, 5, '#26272c') }
  }, seed)
  const back = paint(8, 8, (px, r) => {
    fill(px, 8, 8, def.skin, r, 0.03)
    if (style !== 'bald') { const rows = style === 'long' ? 8 : style === 'bun' ? 5 : 5; for (let y = 0; y < rows; y++) for (let x = 0; x < 8; x++) px(x, y, shade(hairC, 0.92 + r() * 0.12)) }
    else for (let x = 0; x < 8; x++) { px(x, 3, hairC); px(x, 4, hairC) }
  }, seed + 1)
  const side = paint(8, 8, (px, r) => {
    fill(px, 8, 8, def.skin, r, 0.03)
    if (style !== 'bald') { for (let y = 0; y < 3; y++) for (let x = 0; x < 8; x++) px(x, y, shade(hairC, 0.92 + r() * 0.12)); const rows = style === 'long' ? 8 : 5; for (let y = 3; y < rows; y++) for (let x = 4; x < 8; x++) px(x, y, hairC) }
    else for (let y = 3; y < 5; y++) for (let x = 4; x < 8; x++) px(x, y, hairC)
    px(3, 4, shade(def.skin, 0.85)); px(3, 5, shade(def.skin, 0.85)) // orelha
  }, seed + 2)
  const sideR = paint(8, 8, (px) => { const g = side.getContext('2d')!; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const d = g.getImageData(7 - x, y, 1, 1).data; px(x, y, `rgb(${d[0]},${d[1]},${d[2]})`) } }, seed + 3)
  const top = paint(8, 8, (px, r) => { if (style !== 'bald') for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) px(x, y, shade(hairC, 0.92 + r() * 0.16)); else { fill(px, 8, 8, def.skin, r, 0.03); for (let x = 0; x < 8; x++) { px(x, 0, hairC); px(x, 7, hairC) } for (let y = 0; y < 8; y++) { px(0, y, hairC); px(7, y, hairC) } } }, seed + 4)
  const headBottom = paint(8, 8, (px, r) => fill(px, 8, 8, shade(def.skin, 0.9), r), seed + 5)

  // tronco
  const torsoFront = paint(8, 12, (px, r) => {
    fill(px, 8, 12, def.shirt, r, 0.05)
    px(3, 0, def.skin); px(4, 0, def.skin); px(3, 1, shade(def.skin, 0.95)); px(4, 1, shade(def.skin, 0.95))
    if (def.coat) { for (let y = 2; y < 12; y += 3) { px(3, y, '#8ea0b4'); px(4, y, '#8ea0b4') } px(2, 0, '#dfe6ee'); px(5, 0, '#dfe6ee'); px(2, 1, '#dfe6ee'); px(5, 1, '#dfe6ee'); for (let y = 3; y < 8; y++) px(0, y, shade(def.shirt, 0.92)) }
    else if (!f) { for (let x = 0; x < 8; x++) px(x, 10, '#2a2a2e'); px(3, 10, '#cfa84a'); px(4, 10, '#cfa84a'); for (let x = 0; x < 8; x++) px(x, 11, shade(def.pants, 1)) }
    else { for (let x = 0; x < 8; x++) px(x, 11, shade(def.shirt, 0.85)) }
    for (let y = 2; y < 10; y++) { px(0, y, shade(def.shirt, 0.9)); px(7, y, shade(def.shirt, 0.9)) }
  }, seed + 6)
  const torsoBack = paint(8, 12, (px, r) => { fill(px, 8, 12, def.shirt, r, 0.05); for (let x = 0; x < 8; x++) px(x, 11, !f && !def.coat ? def.pants : shade(def.shirt, 0.85)) }, seed + 7)
  const torsoSide = paint(4, 12, (px, r) => { fill(px, 4, 12, def.shirt, r, 0.05); for (let x = 0; x < 4; x++) px(x, 11, !f && !def.coat ? def.pants : shade(def.shirt, 0.85)) }, seed + 8)
  const torsoTop = paint(8, 4, (px, r) => fill(px, 8, 4, def.shirt, r, 0.04), seed + 9)

  // braço (frente/costas/lados)
  const armFace = paint(armW, 12, (px, r) => {
    for (let y = 0; y < 12; y++) for (let x = 0; x < armW; x++) {
      const sleeve = long ? y < 10 : y < 4
      px(x, y, shade(sleeve ? def.shirt : def.skin, 1 + (r() - 0.5) * 0.08))
    }
    if (long) for (let x = 0; x < armW; x++) px(x, 9, shade(def.shirt, 0.82))
  }, seed + 10)
  const armEnd = paint(armW, 4, (px, r) => fill(px, armW, 4, def.skin, r, 0.03), seed + 11)
  const armTop = paint(armW, 4, (px, r) => fill(px, armW, 4, def.shirt, r, 0.04), seed + 12)

  // perna
  const legFace = paint(4, 12, (px, r) => {
    for (let y = 0; y < 12; y++) for (let x = 0; x < 4; x++) px(x, y, y >= 10 ? (y === 11 ? '#e9e9ea' : '#2a2b30') : shade(def.pants, 1 + (r() - 0.5) * 0.08))
  }, seed + 13)
  const legTop = paint(4, 4, (px, r) => fill(px, 4, 4, def.pants, r, 0.04), seed + 14)
  const legBottom = paint(4, 4, (px, r) => fill(px, 4, 4, '#e9e9ea', r, 0.02), seed + 15)

  return {
    head: materials(front, back, side, sideR, top, headBottom),
    torso: materials(torsoFront, torsoBack, torsoSide, torsoSide, torsoTop, torsoTop),
    arm: materials(armFace, armFace, armFace, armFace, armTop, armEnd),
    leg: materials(legFace, legFace, legFace, legFace, legTop, legBottom),
    armW,
  }
}

/** Patch azul-marinho com a logo da Intelite, no peito esquerdo do personagem (x positivo, frente em +z). */
function ChestLogo({ y, z }: { y: number; z: number }) {
  const tex = useTexture('/brand/logo-intelite.webp')
  return (
    <group position={[0.1, y, z]}>
      <Vox p={[0, 0, 0]} s={[0.24, 0.1, 0.012]} t="solid" c="#093963" />
      <mesh position={[0, 0, 0.009]}><planeGeometry args={[0.2, 0.067]} /><meshBasicMaterial map={tex} transparent toneMapped={false} /></mesh>
    </group>
  )
}

function Part({ s, p, mats }: { s: [number, number, number]; p: [number, number, number]; mats: THREE.Material[] }) {
  return <mesh position={p} material={mats}><boxGeometry args={s} /></mesh>
}

export function BlockyCharacter({ def, speedRef, sitting = false }: { def: CharacterDef; speedRef?: { current: number }; sitting?: boolean }) {
  const thL = useRef<Group>(null), thR = useRef<Group>(null), shL = useRef<Group>(null), shR = useRef<Group>(null)
  const body = useRef<Group>(null), head = useRef<Group>(null)
  const [seed] = useState(() => Math.random())
  const t = useRef(seed * 10)
  const skin = useMemo(() => buildSkin(def), [def])
  const f = def.build === 'f'

  const LEG = 12 * K, TORSO = 12 * K, HEAD = 8 * K, LEGW = 4 * K, TW = 8 * K, TD = 4 * K
  const AW = skin.armW * K

  useFrame((_, dt) => {
    const sp = speedRef?.current ?? 0
    t.current += dt * (sp > 0 ? 3.4 + sp * 2.4 : 1.3)
    const s = Math.sin(t.current)
    const set = (g: Group | null, x: number) => { if (g) g.rotation.x = x }
    if (sitting) {
      set(thL.current, -1.5); set(thR.current, -1.5); set(shL.current, -0.5); set(shR.current, -0.5)
    } else {
      const amp = sp > 0 ? 0.75 : 0
      set(thL.current, -s * amp); set(thR.current, s * amp)
      set(shL.current, s * amp); set(shR.current, def.cane ? -0.25 : -s * amp)
    }
    if (body.current) body.current.position.y = sitting ? 0 : sp > 0 ? Math.abs(s) * 0.03 : 0
    if (head.current) {
      head.current.rotation.y = sp > 0 ? 0 : Math.sin(t.current * 0.28) * 0.25
      head.current.rotation.x = sp > 0 ? 0 : Math.sin(t.current * 0.2) * 0.05
    }
  })

  return (
    <group scale={def.height} position-y={sitting ? 0.6 - LEG : 0}>
      <BlobShadow p={[0, 0, 0]} w={0.62} d={0.46} />
      <group ref={body}>
        <group ref={thL} position={[-LEGW / 2, LEG, 0]}><Part s={[LEGW, LEG, LEGW]} p={[0, -LEG / 2, 0]} mats={skin.leg} /></group>
        <group ref={thR} position={[LEGW / 2, LEG, 0]}><Part s={[LEGW, LEG, LEGW]} p={[0, -LEG / 2, 0]} mats={skin.leg} /></group>
        <group position={[0, LEG, 0]} rotation={[def.stoop, 0, 0]}>
          <Part s={[TW, TORSO, TD]} p={[0, TORSO / 2, 0]} mats={skin.torso} />
          {def.logo && <ChestLogo y={TORSO * 0.74} z={TD / 2 + 0.007} />}
          {def.coat && <Vox p={[0, -4 * K, 0]} s={[TW + 0.01, 8 * K, TD + 0.01]} t="wool" c={def.shirt} />}
          <group ref={shL} position={[-(TW / 2 + AW / 2), TORSO - 0.01, 0]}><Part s={[AW, TORSO, TD]} p={[0, -TORSO / 2 + 0.02, 0]} mats={skin.arm} /></group>
          <group ref={shR} position={[TW / 2 + AW / 2, TORSO - 0.01, 0]}>
            <Part s={[AW, TORSO, TD]} p={[0, -TORSO / 2 + 0.02, 0]} mats={skin.arm} />
            {def.cane && <Vox p={[0.02, -TORSO - 0.1, TD / 2 + 0.06]} s={[0.05, 1.0, 0.05]} t="log_side" c="#8a6a45" />}
          </group>
          <group ref={head} position={[0, TORSO + HEAD / 2, def.stoop * 0.12]}>
            <Part s={[HEAD, HEAD, HEAD]} p={[0, 0, 0]} mats={skin.head} />
            {def.hairStyle === 'long' && <Vox p={[0, -0.26, -HEAD / 2 - 0.045]} s={[HEAD + 0.01, 0.56, 0.1]} t="wool" c={def.hair} />}
            {def.hairStyle === 'bun' && <Vox p={[0, HEAD / 2 + 0.07, -0.1]} s={[0.2, 0.18, 0.2]} t="wool" c={def.hair} />}
          </group>
        </group>
      </group>
      {f && null}
    </group>
  )
}
