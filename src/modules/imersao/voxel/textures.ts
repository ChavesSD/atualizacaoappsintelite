import * as THREE from 'three'

/**
 * Texturas em pixel art 16×16 geradas por código (sem arquivos), como as de blocos do Minecraft:
 * ruído de poucas cores por pixel, filtro "nearest" ao ampliar e mipmaps ao longe. 1 textura = 1 m (1 pixel = 6,25 cm).
 */
export type TexName =
  | 'grass_top' | 'grass_side' | 'dirt' | 'stone' | 'sand' | 'planks' | 'log_side' | 'log_top' | 'leaves' | 'glass'
  | 'concrete' | 'panel' | 'tile' | 'asphalt' | 'brick' | 'solar' | 'water' | 'metal' | 'cloud' | 'solid' | 'wool' | 'sandstone'

const SIZE = 16

function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
}
const hash = (name: string) => [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)

type Draw = (g: CanvasRenderingContext2D, rnd: () => number) => void
const pick = (rnd: () => number, list: string[]) => list[Math.floor(rnd() * list.length)]
const dot = (g: CanvasRenderingContext2D, x: number, y: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, 1, 1) }
const noise = (g: CanvasRenderingContext2D, rnd: () => number, list: string[]) => { for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) dot(g, x, y, pick(rnd, list)) }

const DRAW: Record<TexName, Draw> = {
  grass_top: (g, r) => noise(g, r, ['#5fae3c', '#68b843', '#58a437', '#6cc04a', '#62b03f']),
  dirt: (g, r) => { noise(g, r, ['#866043', '#79553a', '#8f6a4b', '#6f4d34']); for (let i = 0; i < 12; i++) dot(g, Math.floor(r() * 16), Math.floor(r() * 16), '#5c3f2a') },
  grass_side: (g, r) => {
    noise(g, r, ['#866043', '#79553a', '#8f6a4b', '#6f4d34'])
    for (let x = 0; x < SIZE; x++) { const h = 3 + Math.floor(r() * 3); for (let y = 0; y < h; y++) dot(g, x, y, pick(r, ['#5fae3c', '#68b843', '#58a437', '#6cc04a'])) }
  },
  stone: (g, r) => { noise(g, r, ['#7d7d7d', '#8a8a8a', '#737373', '#939393']); for (let i = 0; i < 10; i++) dot(g, Math.floor(r() * 16), Math.floor(r() * 16), '#626262') },
  sandstone: (g, r) => { noise(g, r, ['#dccb8c', '#d6c487', '#e3d49a']); for (let x = 0; x < SIZE; x++) { dot(g, x, 4, '#c7b577'); dot(g, x, 11, '#c7b577') } },
  sand: (g, r) => noise(g, r, ['#e3d49a', '#dccb8c', '#ead9a2', '#d6c487']),
  planks: (g, r) => {
    noise(g, r, ['#a98050', '#b0885a', '#a37a4a', '#ad8454'])
    for (const y of [3, 7, 11, 15]) for (let x = 0; x < SIZE; x++) dot(g, x, y, '#7e5c34')
    for (const [x, y] of [[5, 0], [11, 4], [3, 8], [9, 12]]) for (let k = 0; k < 3; k++) dot(g, x, y + k, '#8c6a40')
  },
  log_side: (g, r) => { noise(g, r, ['#5e4426', '#6a4e2c', '#553d22', '#654a29']); for (let x = 0; x < SIZE; x += 3) for (let y = 0; y < SIZE; y++) if (r() > 0.35) dot(g, x, y, '#46321c') },
  log_top: (g, r) => {
    noise(g, r, ['#a98050', '#b0885a', '#a37a4a'])
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); if (d > 6.5) dot(g, x, y, '#5e4426'); else if (Math.floor(d) % 2 === 1) dot(g, x, y, '#8e6a3f') }
  },
  leaves: (g, r) => {
    g.clearRect(0, 0, SIZE, SIZE)
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (r() > 0.14) dot(g, x, y, pick(r, ['#3f9d3a', '#4cae43', '#358f33', '#56b94b', '#2f8530']))
  },
  glass: g => {
    g.clearRect(0, 0, SIZE, SIZE)
    g.fillStyle = 'rgba(150,205,240,0.38)'; g.fillRect(0, 0, SIZE, SIZE)
    g.fillStyle = '#d9efff'
    for (let i = 0; i < SIZE; i++) { g.fillRect(i, 0, 1, 1); g.fillRect(i, 15, 1, 1); g.fillRect(0, i, 1, 1); g.fillRect(15, i, 1, 1) }
    g.fillStyle = 'rgba(255,255,255,0.8)'
    for (const [x, y] of [[3, 2], [4, 3], [5, 4], [9, 8], [10, 9], [11, 10]]) g.fillRect(x, y, 1, 1)
  },
  concrete: (g, r) => noise(g, r, ['#f4f4f4', '#efefef', '#f8f8f8', '#ececec']),
  wool: (g, r) => noise(g, r, ['#f6f6f6', '#f0f0f0', '#fafafa', '#eeeeee', '#f3f3f3']),
  panel: (g, r) => {
    noise(g, r, ['#f6f6f6', '#f1f1f1', '#fafafa'])
    for (let i = 0; i < SIZE; i++) { dot(g, i, 0, '#d8d8d8'); dot(g, 0, i, '#e4e4e4'); dot(g, i, 8, '#e6e6e6') }
    dot(g, 7, 8, '#d0d0d0'); dot(g, 8, 8, '#d0d0d0')
  },
  tile: (g, r) => {
    noise(g, r, ['#e9eef2', '#e4eaef', '#eef3f6'])
    for (let i = 0; i < SIZE; i++) { dot(g, i, 7, '#c4cfd9'); dot(g, i, 15, '#c4cfd9'); dot(g, 7, i, '#c4cfd9'); dot(g, 15, i, '#c4cfd9') }
  },
  asphalt: (g, r) => noise(g, r, ['#3a3d43', '#34373c', '#3f4248', '#303338', '#383b41']),
  brick: (g, r) => {
    noise(g, r, ['#a2432a', '#ad4b2f', '#983d26'])
    for (let i = 0; i < SIZE; i++) { dot(g, i, 3, '#cfc9c0'); dot(g, i, 7, '#cfc9c0'); dot(g, i, 11, '#cfc9c0'); dot(g, i, 15, '#cfc9c0') }
    for (const [x, y0] of [[3, 0], [11, 4], [3, 8], [11, 12]]) for (let k = 0; k < 3; k++) dot(g, x, y0 + k, '#cfc9c0')
  },
  solar: (g, r) => {
    noise(g, r, ['#12357d', '#143b88', '#102f72'])
    for (let i = 0; i < SIZE; i++) for (const k of [3, 7, 11]) { dot(g, i, k, '#7fa4e6'); dot(g, k, i, '#7fa4e6') }
    for (let i = 0; i < SIZE; i++) { dot(g, i, 0, '#d4dbe4'); dot(g, i, 15, '#d4dbe4'); dot(g, 0, i, '#d4dbe4'); dot(g, 15, i, '#d4dbe4') }
  },
  water: (g, r) => { noise(g, r, ['#2f8fd8', '#3a9be3', '#2a86cf']); for (let i = 0; i < 14; i++) dot(g, Math.floor(r() * 16), Math.floor(r() * 16), '#8fd0ff') },
  metal: (g, r) => { noise(g, r, ['#cdd2da', '#c3c8d0', '#d6dae1']); for (let i = 0; i < SIZE; i++) dot(g, i, 0, '#9aa1ab') },
  cloud: (g, r) => noise(g, r, ['#ffffff', '#fbfdff', '#f3f8fd']),
  solid: g => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, SIZE, SIZE) },
}

const baseCanvas = new Map<TexName, HTMLCanvasElement>()
function canvasFor(name: TexName): HTMLCanvasElement {
  let c = baseCanvas.get(name)
  if (!c) {
    c = document.createElement('canvas')
    c.width = c.height = SIZE
    DRAW[name](c.getContext('2d')!, rng(hash(name)))
    baseCanvas.set(name, c)
  }
  return c
}

const texCache = new Map<string, THREE.CanvasTexture>()
/** Textura pixel art repetida rx × ry vezes (1 repetição = 1 m). */
export function getTexture(name: TexName, rx = 1, ry = 1): THREE.CanvasTexture {
  const q = (v: number) => Math.max(1 / 16, Math.round(v * 16) / 16)
  const kx = q(rx), ky = q(ry)
  const key = `${name}:${kx}:${ky}`
  let t = texCache.get(key)
  if (!t) {
    t = new THREE.CanvasTexture(canvasFor(name))
    t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.magFilter = THREE.NearestFilter
    t.minFilter = THREE.NearestMipmapLinearFilter
    t.anisotropy = 4
    t.repeat.set(kx, ky)
    texCache.set(key, t)
  }
  return t
}

/** Cria uma textura nearest a partir de um canvas qualquer (skins, logos, bandeiras). */
export function pixelTexture(canvas: HTMLCanvasElement, mip = false): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.magFilter = THREE.NearestFilter
  t.minFilter = mip ? THREE.NearestMipmapLinearFilter : THREE.NearestFilter
  t.generateMipmaps = mip
  return t
}

export const TRANSPARENT: Partial<Record<TexName, { alphaTest?: number; opacity?: number }>> = {
  leaves: { alphaTest: 0.5 },
  glass: { opacity: 1 },
  water: { opacity: 0.82 },
}
