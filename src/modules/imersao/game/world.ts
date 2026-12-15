/** Layout da clínica (unidades em metros). Colisões AABB e pontos de interação. */
export interface Box { x: number; z: number; w: number; d: number }

export const BOUNDS = { minX: -12, maxX: 12, minZ: -8, maxZ: 8 }

/**
 * Salas fechadas (a oeste: consultório e sala de exames lado a lado; a nordeste: banheiro).
 * `door.side` = parede com a porta; `lo..hi` = vão ao longo dela (~1,8 m, bem largo para acessibilidade).
 * `walls` = paredes que precisam ser desenhadas (as que coincidem com a parede externa ou com a sala vizinha ficam de fora).
 */
export type Side = 'n' | 's' | 'e' | 'w'
export interface Room { id: string; label: string; x0: number; x1: number; z0: number; z1: number; door: { side: Side; lo: number; hi: number }; walls: Side[]; color: string }

export const consultRoom: Room = { id: 'consult', label: 'CONSULTÓRIO 02', x0: -12, x1: -8.6, z0: -8, z1: -2.6, door: { side: 'e', lo: -5.6, hi: -3.8 }, walls: ['e', 's'], color: '#093963' }
export const examRoom: Room = { id: 'exam', label: 'SALA DE EXAMES', x0: -12, x1: -8.6, z0: -2.6, z1: 2.4, door: { side: 'e', lo: -1.2, hi: 0.6 }, walls: ['e', 's'], color: '#0E8A7D' }
export const wcRoom: Room = { id: 'wc', label: 'BANHEIRO', x0: 8.4, x1: 12, z0: -8, z1: -3.2, door: { side: 's', lo: 9.0, hi: 10.8 }, walls: ['w', 's'], color: '#5b6b7a' }
export const rooms = [consultRoom, examRoom, wcRoom]

const T = 0.2 // espessura das paredes

/** Segmentos de parede (com o vão da porta) como caixas de colisão. */
function wallBoxes(r: Room): Box[] {
  const out: Box[] = []
  for (const side of r.walls) {
    const alongZ = side === 'e' || side === 'w'
    const fixed = side === 'e' ? r.x1 : side === 'w' ? r.x0 : side === 's' ? r.z1 : r.z0
    const [a, b] = alongZ ? [r.z0, r.z1] : [r.x0, r.x1]
    const gaps = r.door.side === side ? [[a, r.door.lo], [r.door.hi, b]] : [[a, b]]
    for (const [u0, u1] of gaps) {
      if (u1 - u0 <= 0.01) continue
      const mid = (u0 + u1) / 2
      out.push(alongZ ? { x: fixed, z: mid, w: T, d: u1 - u0 } : { x: mid, z: fixed, w: u1 - u0, d: T })
    }
  }
  return out
}

export const colliders: Box[] = [
  { x: 5, z: -4, w: 5, d: 1 }, // balcão da recepção (2 guichês)
  { x: -2, z: 4.5, w: 4, d: 0.8 }, // fileira de cadeiras (sala de espera)
  { x: -2, z: 6.5, w: 4, d: 0.8 },
  { x: 4.6, z: 4.0, w: 0.6, d: 0.6 }, // totem (de frente para quem entra)
  { x: -5.2, z: 5.6, w: 0.9, d: 0.6 }, // mesa de centro da espera
  { x: -9.6, z: 7.6, w: 2.6, d: 0.55 }, // aparador do café
  ...rooms.flatMap(wallBoxes),
  // consultório
  { x: -10.5, z: -5.6, w: 2, d: 0.9 }, // mesa
  { x: -10.9, z: -3.3, w: 1.9, d: 0.8 }, // maca
  { x: -11.72, z: -7.0, w: 0.4, d: 1.4 }, // armário
  { x: -10.1, z: -4.7, w: 0.45, d: 0.45 }, // cadeira do paciente
  // sala de exames
  { x: -10.4, z: 1.1, w: 1.9, d: 0.8 }, // maca
  { x: -11.72, z: -1.4, w: 0.4, d: 1.4 }, // armário
  { x: -10.3, z: -2.2, w: 0.9, d: 0.5 }, // carrinho de equipamento
  { x: -9.3, z: 1.2, w: 0.45, d: 0.45 }, // banqueta
  { x: -11.4, z: 0.2, w: 0.4, d: 0.4 }, // luminária de exame
  { x: -9.1, z: 1.9, w: 0.4, d: 0.4 }, // suporte de soro
  // banheiro
  { x: 11.45, z: -7.4, w: 0.7, d: 0.8 }, // vaso sanitário
  { x: 9.3, z: -7.65, w: 1.4, d: 0.6 }, // pia
]

export type InteractId = 'totem' | 'reception' | 'panel' | 'doctor' | 'exam' | 'exit' | 'tech' | 'cafe' | 'wc' | 'seat'

export interface Interactable { id: InteractId; label: string; x: number; z: number; radius: number }

export const interactables: Interactable[] = [
  { id: 'tech', label: 'JL — técnico da Intelite', x: 0.6, z: 1.6, radius: 1.8 }, // x/z são atualizados enquanto o JL anda
  { id: 'totem', label: 'Totem de autoatendimento', x: 4.6, z: 4.5, radius: 2.2 },
  { id: 'reception', label: 'Recepção', x: 5, z: -2.8, radius: 2.6 },
  { id: 'seat', label: 'Sentar na cadeira', x: 0, z: 3.7, radius: 1.3 },
  { id: 'panel', label: 'Painel de chamadas', x: -1.5, z: 1.5, radius: 2.4 },
  { id: 'doctor', label: 'Consultório 02', x: -10.5, z: -4, radius: 2.4 },
  { id: 'exam', label: 'Setor de exames', x: -10.3, z: -0.4, radius: 2.4 },
  { id: 'exit', label: 'Saída da clínica', x: 11, z: 4.6, radius: 2.2 },
  { id: 'cafe', label: 'Cantinho do café', x: -9.6, z: 6.6, radius: 1.8 },
  { id: 'wc', label: 'Banheiro', x: 9.9, z: -2.2, radius: 1.8 },
]

/** Onde o técnico JL está agora (a cena atualiza). */
export const techPos = interactables[0]

/** Posição atual do jogador e da câmera (a cena atualiza; usado para abrir portas e rebaixar paredes). */
export const playerPos = { x: 0, z: 0 }
export const camPos = { x: 0, z: 0 }

/** Cadeira reservada ao jogador na sala de espera (a ponta da fileira norte; fica de frente para a TV). */
export const seatPose = { x: 0, z: 4.5, standX: 0, standZ: 3.5 }

export const spawn = { x: 3, z: 5.0 }

/** Posição e rotação do totem: de frente para a porta de entrada (x 3, z 8). */
export const totemPose = { x: 4.6, z: 4.0, ry: Math.atan2(3 - 4.6, 8 - 4.0) }

export function blocked(x: number, z: number, r = 0.35): boolean {
  if (x < BOUNDS.minX + r || x > BOUNDS.maxX - r || z < BOUNDS.minZ + r || z > BOUNDS.maxZ - r) return true
  return colliders.some(b => Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r)
}
