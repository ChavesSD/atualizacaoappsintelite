import { useMemo, type ReactNode } from 'react'
import * as THREE from 'three'
import { TRANSPARENT, getTexture, type TexName } from './textures'

/**
 * Bloco estilo Minecraft: caixa com textura pixel art repetida a cada metro, sem iluminação dinâmica
 * e com o brilho fixo por face do jogo (topo claro, lados médios, base escura). Barato e igual em qualquer aparelho.
 */
export type V3 = [number, number, number]
export type FaceTex = TexName | { top?: TexName; side?: TexName; bottom?: TexName }

// ordem das faces do BoxGeometry: +x, -x, +y, -y, +z, -z
export const FACE_SHADE = [0.72, 0.72, 1, 0.55, 0.86, 0.86] as const

const matCache = new Map<string, THREE.MeshBasicMaterial>()
function faceMat(name: TexName, rx: number, ry: number, shade: number, tint: string, glow: boolean, opacity?: number): THREE.MeshBasicMaterial {
  const key = `${name}|${rx.toFixed(3)}|${ry.toFixed(3)}|${glow ? 1 : shade}|${tint}|${opacity ?? ''}`
  let m = matCache.get(key)
  if (!m) {
    const tr = TRANSPARENT[name]
    const c = new THREE.Color(tint)
    if (!glow) c.multiplyScalar(shade)
    m = new THREE.MeshBasicMaterial({
      map: getTexture(name, rx, ry),
      color: c,
      transparent: !!tr && tr.alphaTest === undefined || opacity !== undefined,
      alphaTest: tr?.alphaTest ?? 0,
      opacity: opacity ?? tr?.opacity ?? 1,
      side: tr?.alphaTest !== undefined ? THREE.DoubleSide : THREE.FrontSide,
      depthWrite: !(tr && tr.alphaTest === undefined && name !== 'water') || opacity === undefined,
    })
    matCache.set(key, m)
  }
  return m
}

export function voxMaterials(s: V3, t: FaceTex, tint: string, glow: boolean, opacity?: number): THREE.MeshBasicMaterial[] {
  const top = typeof t === 'string' ? t : t.top ?? t.side ?? 'concrete'
  const side = typeof t === 'string' ? t : t.side ?? t.top ?? 'concrete'
  const bottom = typeof t === 'string' ? t : t.bottom ?? t.side ?? 'concrete'
  const [w, h, d] = s
  return [
    faceMat(side, d, h, FACE_SHADE[0], tint, glow, opacity),
    faceMat(side, d, h, FACE_SHADE[1], tint, glow, opacity),
    faceMat(top, w, d, FACE_SHADE[2], tint, glow, opacity),
    faceMat(bottom, w, d, FACE_SHADE[3], tint, glow, opacity),
    faceMat(side, w, h, FACE_SHADE[4], tint, glow, opacity),
    faceMat(side, w, h, FACE_SHADE[5], tint, glow, opacity),
  ]
}

interface VoxProps {
  p: V3
  s: V3
  t?: FaceTex
  /** cor multiplicada à textura (as texturas neutras viram "lã/concreto" coloridos) */
  c?: string
  /** brilho próprio: sem sombreamento por face (luzes, telas) */
  glow?: boolean
  opacity?: number
  ry?: number
  rx?: number
  rz?: number
  children?: ReactNode
}

/** Caixa texturizada centrada em `p` com tamanho `s`. */
export function Vox({ p, s, t = 'concrete', c = '#ffffff', glow = false, opacity, ry = 0, rx = 0, rz = 0, children }: VoxProps) {
  const mats = useMemo(() => voxMaterials(s, t, c, glow, opacity), [s[0], s[1], s[2], typeof t === 'string' ? t : `${t.top}${t.side}${t.bottom}`, c, glow, opacity]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <mesh position={p} rotation={[rx, ry, rz]} material={mats}>
      <boxGeometry args={s} />
      {children}
    </mesh>
  )
}

/** Sombra "blob" quadrada sob entidades (o Minecraft não usa sombras em tempo real). */
export function BlobShadow({ p, w, d, a = 0.28 }: { p: V3; w: number; d: number; a?: number }) {
  return (
    <mesh position={[p[0], p[1] + 0.012, p[2]]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[w, d]} />
      <meshBasicMaterial color="#000000" transparent opacity={a} depthWrite={false} />
    </mesh>
  )
}
