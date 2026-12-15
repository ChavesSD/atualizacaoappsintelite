import { describe, expect, it } from 'vitest'
import { BOUNDS, blocked, interactables, seatPose, spawn } from './world'

/** BFS em grade de 0.2 m usando a mesma colisão do jogo: todos os pontos de interação precisam ser alcançáveis. */
function reachable() {
  const step = 0.2
  const key = (x: number, z: number) => `${Math.round(x / step)},${Math.round(z / step)}`
  const seen = new Set<string>([key(spawn.x, spawn.z)])
  const q: [number, number][] = [[spawn.x, spawn.z]]
  while (q.length) {
    const [x, z] = q.shift()!
    for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
      const nx = x + dx
      const nz = z + dz
      if (nx < BOUNDS.minX || nx > BOUNDS.maxX || nz < BOUNDS.minZ || nz > BOUNDS.maxZ) continue
      const k = key(nx, nz)
      if (seen.has(k) || blocked(nx, nz)) continue
      seen.add(k)
      q.push([nx, nz])
    }
  }
  return (x: number, z: number) => seen.has(key(x, z))
}

describe('layout da clínica', () => {
  it('o ponto de partida não está bloqueado', () => {
    expect(blocked(spawn.x, spawn.z)).toBe(false)
  })

  it('cada ponto de interação é alcançável a pé a partir do spawn (dentro do raio)', () => {
    const ok = reachable()
    const failures: string[] = []
    for (const i of interactables) {
      let found = false
      for (let a = 0; a < 360 && !found; a += 10) {
        for (const r of [0.5, 1, 1.5, i.radius * 0.8]) {
          const x = i.x + Math.cos((a * Math.PI) / 180) * r
          const z = i.z + Math.sin((a * Math.PI) / 180) * r
          if (ok(x, z)) { found = true; break }
        }
      }
      if (!found) failures.push(i.id)
    }
    expect(failures).toEqual([])
  })

  it('ao levantar da cadeira o jogador volta a um ponto livre e alcançável (nunca fica preso)', () => {
    expect(blocked(seatPose.standX, seatPose.standZ)).toBe(false)
    const ok = reachable()
    expect(ok(seatPose.standX, seatPose.standZ)).toBe(true)
  })
})
