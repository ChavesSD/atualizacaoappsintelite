/** Camada de áudio independente: sinal sonoro (Web Audio) e narração (voz do navegador como fallback). */
let ctx: AudioContext | null = null
export const audioState = { muted: false, volume: 0.8 }

export function chime() {
  if (audioState.muted) return
  try {
    ctx ??= new AudioContext()
    const t = ctx.currentTime
    ;[880, 659].forEach((f, i) => {
      const o = ctx!.createOscillator()
      const g = ctx!.createGain()
      o.type = 'sine'
      o.frequency.value = f
      g.gain.setValueAtTime(0.0001, t + i * 0.3)
      g.gain.exponentialRampToValueAtTime(0.3 * audioState.volume, t + i * 0.3 + 0.03)
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.3 + 0.5)
      o.connect(g).connect(ctx!.destination)
      o.start(t + i * 0.3)
      o.stop(t + i * 0.3 + 0.55)
    })
  } catch { /* áudio indisponível: a experiência continua */ }
}

/** AudioContext compartilhado (criado sob demanda; pode estar suspenso até o primeiro gesto do usuário). */
export function audioCtx(): AudioContext | null {
  try {
    ctx ??= new AudioContext()
    return ctx
  } catch { return null }
}

function noiseBuffer(c: AudioContext, seconds: number) {
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return buf
}

/** Som de interface ao passar o mouse: blip curto e agudo, estilo videogame. */
export function uiHover() {
  if (audioState.muted) return
  const c = audioCtx()
  if (!c) return
  void c.resume()
  const t = c.currentTime
  const v = audioState.volume
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = 'square'
  o.frequency.setValueAtTime(540, t)
  o.frequency.exponentialRampToValueAtTime(1080, t + 0.07)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.09 * v, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11)
  o.connect(g).connect(c.destination)
  o.start(t)
  o.stop(t + 0.12)
}

/** Som de confirmação "power-up": arpejo ascendente, estrondo grave e varredura de ruído. */
export function uiClick() {
  if (audioState.muted) return
  const c = audioCtx()
  if (!c) return
  void c.resume()
  const t = c.currentTime
  const v = audioState.volume
  ;[392, 523.25, 659.25, 987.77].forEach((f, i) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = i % 2 ? 'square' : 'sawtooth'
    o.frequency.value = f
    const s = t + i * 0.065
    g.gain.setValueAtTime(0.0001, s)
    g.gain.exponentialRampToValueAtTime(0.13 * v, s + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, s + 0.22)
    o.connect(g).connect(c.destination)
    o.start(s)
    o.stop(s + 0.24)
  })
  const sub = c.createOscillator()
  const sg = c.createGain()
  sub.type = 'sine'
  sub.frequency.setValueAtTime(150, t)
  sub.frequency.exponentialRampToValueAtTime(45, t + 0.3)
  sg.gain.setValueAtTime(0.35 * v, t)
  sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.35)
  sub.connect(sg).connect(c.destination)
  sub.start(t)
  sub.stop(t + 0.37)
  const n = c.createBufferSource()
  n.buffer = noiseBuffer(c, 0.5)
  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.Q.value = 1.2
  bp.frequency.setValueAtTime(400, t)
  bp.frequency.exponentialRampToValueAtTime(6000, t + 0.4)
  const ng = c.createGain()
  ng.gain.setValueAtTime(0.0001, t)
  ng.gain.exponentialRampToValueAtTime(0.16 * v, t + 0.08)
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.45)
  n.connect(bp).connect(ng).connect(c.destination)
  n.start(t)
  n.stop(t + 0.5)
}
