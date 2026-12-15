import { create } from 'zustand'
import { audioCtx, audioState } from './audio'

/**
 * Música de fundo gerada em tempo real (sem arquivo de áudio, sem direitos autorais): clima leve e ensolarado,
 * andamento de ~100 BPM, acordes maiores com sétima, marimba arpejada, baixo suave e chocalho.
 * Controle de volume e mudo próprios, salvos no navegador. Só toca após o primeiro gesto (regra dos navegadores).
 */
export const BPM = 100
const STEP = 60 / BPM / 2 // colcheia
const STEPS_PER_CHORD = 16 // 2 compassos de 4/4 em colcheias

// Sol maior: Gmaj7 – Em7 – Cmaj7 – D7 (alegre, tipo "praia")
export const CHORDS: { root: number; tones: number[] }[] = [
  { root: 43, tones: [55, 59, 62, 66] }, // G2 | G3 B3 D4 F#4
  { root: 40, tones: [52, 55, 59, 62] }, // E2 | E3 G3 B3 D4
  { root: 36, tones: [52, 55, 59, 64] }, // C2 | E3 G3 B3 E4
  { root: 38, tones: [54, 57, 60, 64] }, // D2 | F#3 A3 C4 E4
]
const SCALE = [0, 2, 4, 7, 9] // pentatônica maior (relativa à tônica Sol)
const TONIC = 67 // G4

export interface Step { chord: number; bass?: number; pad?: number[]; arp?: number; shaker?: boolean; rim?: boolean }

/** Padrão determinístico de cada colcheia (testável sem áudio). */
export function stepAt(n: number): Step {
  const chord = Math.floor(n / STEPS_PER_CHORD) % CHORDS.length
  const i = n % STEPS_PER_CHORD
  const c = CHORDS[chord]
  const s: Step = { chord }
  if (i === 0) s.pad = c.tones
  if (i === 0 || i === 6 || i === 8 || i === 14) s.bass = c.root
  if (i % 2 === 1) s.shaker = true
  if (i === 4 || i === 12) s.rim = true
  const arpPattern = [0, 1, 2, 3, 2, 1, 2, 3]
  if (i % 2 === 0) s.arp = c.tones[arpPattern[(i / 2) % 8] % c.tones.length] + 12
  // pequena melodia pentatônica sobre o arpejo, nos tempos fracos, que muda a cada repetição
  if (i === 5 || i === 13) s.arp = TONIC + SCALE[(n * 7 + i) % SCALE.length] + (i === 13 ? 0 : 12)
  return s
}

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

interface MusicState { volume: number; muted: boolean; playing: boolean; setVolume: (v: number) => void; setMuted: (m: boolean) => void }

const saved = (() => { try { return JSON.parse(localStorage.getItem('ai-music') ?? '{}') } catch { return {} } })() as { volume?: number; muted?: boolean }
const persist = (s: MusicState) => { try { localStorage.setItem('ai-music', JSON.stringify({ volume: s.volume, muted: s.muted })) } catch { /* ignora */ } }

export const useMusic = create<MusicState>((set, get) => ({
  volume: saved.volume ?? 0.5,
  muted: saved.muted ?? false,
  playing: false,
  setVolume: v => { set({ volume: v }); applyGain(); persist(get()) },
  setMuted: m => { set({ muted: m }); applyGain(); persist(get()) },
}))

let master: GainNode | null = null
let analyser: AnalyserNode | null = null
let timer: ReturnType<typeof setInterval> | null = null
let nextTime = 0
let step = 0
let noise: AudioBuffer | null = null

/** Nível de saída para diagnóstico (0..1). */
export function musicLevel(): number {
  if (!analyser) return 0
  const d = new Uint8Array(analyser.fftSize)
  analyser.getByteTimeDomainData(d)
  let max = 0
  for (const v of d) max = Math.max(max, Math.abs(v - 128))
  return max / 128
}

function applyGain() {
  if (!master) return
  const c = master.context
  const { volume, muted } = useMusic.getState()
  const target = muted || audioState.muted ? 0 : volume * volume * 1.0
  master.gain.cancelScheduledValues(c.currentTime)
  master.gain.linearRampToValueAtTime(target, c.currentTime + 0.25)
}

function voice(c: AudioContext, out: AudioNode, type: OscillatorType, f: number, t: number, dur: number, peak: number, attack = 0.005, detune = 0) {
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.value = f
  o.detune.value = detune
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(out)
  o.start(t)
  o.stop(t + dur + 0.05)
}

function schedule(c: AudioContext, s: Step, t: number) {
  if (!master) return
  if (s.pad) for (const m of s.pad) {
    voice(c, master, 'triangle', mtof(m), t, STEP * 15, 0.035, 0.5, -6)
    voice(c, master, 'sine', mtof(m) * 2, t, STEP * 15, 0.012, 0.8, 5)
  }
  if (s.bass) voice(c, master, 'sine', mtof(s.bass), t, STEP * 1.8, 0.22, 0.01)
  if (s.arp) {
    voice(c, master, 'triangle', mtof(s.arp), t, 0.55, 0.11, 0.004)
    voice(c, master, 'sine', mtof(s.arp) * 2, t, 0.3, 0.035, 0.003)
  }
  if (s.shaker) {
    noise ??= (() => { const b = c.createBuffer(1, Math.floor(c.sampleRate * 0.1), c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b })()
    const n = c.createBufferSource()
    n.buffer = noise
    const hp = c.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 6500
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07)
    n.connect(hp).connect(g).connect(master)
    n.start(t)
  }
  if (s.rim) voice(c, master, 'square', 1700, t, 0.04, 0.025, 0.002)
}

function tick() {
  const c = master?.context
  if (!c) return
  while (nextTime < c.currentTime + 0.6) {
    schedule(c as AudioContext, stepAt(step), Math.max(nextTime, c.currentTime))
    nextTime += STEP
    step++
  }
}

export function startMusic() {
  if (timer) return
  const c = audioCtx()
  if (!c) return
  void c.resume()
  master = c.createGain()
  master.gain.value = 0
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 7000
  analyser = c.createAnalyser()
  analyser.fftSize = 1024
  master.connect(lp).connect(analyser)
  lp.connect(c.destination)
  nextTime = c.currentTime + 0.1
  step = 0
  timer = setInterval(tick, 100)
  tick()
  useMusic.setState({ playing: true })
  applyGain()
}

export function stopMusic() {
  if (timer) clearInterval(timer)
  timer = null
  if (master) {
    const c = master.context
    master.gain.cancelScheduledValues(c.currentTime)
    master.gain.linearRampToValueAtTime(0, c.currentTime + 0.4)
    const m = master
    setTimeout(() => m.disconnect(), 600)
  }
  master = null
  useMusic.setState({ playing: false })
}

/** Liga a música agora ou, se o navegador bloquear, no primeiro gesto do usuário. */
export function autoStartMusic() {
  const go = () => {
    window.removeEventListener('pointerdown', go)
    window.removeEventListener('keydown', go)
    startMusic()
  }
  window.addEventListener('pointerdown', go, { once: true })
  window.addEventListener('keydown', go, { once: true })
}
