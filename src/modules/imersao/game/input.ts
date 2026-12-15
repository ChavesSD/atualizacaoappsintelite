/** Estado de entrada compartilhado entre teclado, mouse e controles de toque. */
export const keys: Record<string, boolean> = {}
/** Joystick virtual: x (direita +), y (frente +), ambos em [-1, 1]. */
export const joy = { x: 0, y: 0, run: false }
/** Giro de câmera acumulado por arrasto de toque (rad), consumido a cada frame. */
export const camInput = { dYaw: 0 }

/** Setas funcionam como WASD. */
const ALIAS: Record<string, string> = { ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD' }
export const keyCode = (e: KeyboardEvent) => ALIAS[e.code] ?? e.code

/** Zera todo o estado de entrada (evita personagem andando sozinho por tecla "presa" ao trocar de tela ou perder o foco). */
export function resetInput() {
  for (const k of Object.keys(keys)) delete keys[k]
  joy.x = 0; joy.y = 0; joy.run = false
  camInput.dYaw = 0
}

export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window
}
