import { create } from 'zustand'
import { audioState } from './audio'
import { NARRATIONS, type NarrationKey } from './narrationTexts'

/**
 * Narrador: toca MP3 pré-gerado quando listado em /imersao/audio/manifest.json; senão usa a voz do navegador
 * (prefere vozes "Natural/Neural" pt-BR); se nada disso estiver disponível ou estiver mudo, as
 * legendas avançam por tempo estimado. A experiência nunca depende do áudio.
 */
interface NarrationState {
  current: { id: string; sentences: string[]; index: number } | null
  muted: boolean
  volume: number
  subtitles: boolean
  setMuted: (m: boolean) => void
  setVolume: (v: number) => void
  setSubtitles: (s: boolean) => void
}

const load = (): Partial<Pick<NarrationState, 'muted' | 'volume' | 'subtitles'>> => {
  try { return JSON.parse(localStorage.getItem('ai-audio') ?? '{}') } catch { return {} }
}
const save = (s: NarrationState) => {
  try { localStorage.setItem('ai-audio', JSON.stringify({ muted: s.muted, volume: s.volume, subtitles: s.subtitles })) } catch { /* ignora */ }
}

const saved = typeof localStorage !== 'undefined' ? load() : {}
audioState.muted = saved.muted ?? false
audioState.volume = saved.volume ?? 0.8

export const useNarration = create<NarrationState>((set, get) => ({
  current: null,
  muted: audioState.muted,
  volume: audioState.volume,
  subtitles: saved.subtitles ?? true,
  setMuted: m => { audioState.muted = m; if (m && typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); curAudio?.pause(); set({ muted: m }); save(get()) },
  setVolume: v => { audioState.volume = v; if (curAudio) curAudio.volume = v; set({ volume: v }); save(get()) },
  setSubtitles: s => { set({ subtitles: s }); save(get()) },
}))

let token = 0
let curAudio: HTMLAudioElement | null = null
let manifest: Set<string> | null = null
let manifestLoad: Promise<void> | null = null
const played = new Set<string>()

function loadManifest() {
  manifestLoad ??= (typeof fetch === 'undefined' ? Promise.resolve() : fetch('/imersao/audio/manifest.json')
    .then(r => (r.ok ? r.json() : []))
    .then((arr: unknown) => { manifest = new Set(Array.isArray(arr) ? (arr as string[]) : []) })
    .catch(() => { manifest = new Set() }))
  return manifestLoad
}

/** Pronúncia correta para a voz: "Intelite" se fala "intélite" (as legendas continuam com a grafia original). */
export const forSpeech = (t: string) => t.replace(/Intelite/g, 'Intélite')

const estimate = (t: string) => Math.max(1500, t.length * 62 + 600)

/** Nomes de vozes pt-BR femininas conhecidas (Edge/Windows, Google, Apple), da mais natural para a menos. */
const FEMALE = /francisca|thalita|vit[óo]ria|luciana|fernanda|maria|helo[ií]sa|camila|ana|google portugu[eê]s|female|feminina/i
const MALE = /antonio|ant[ôo]nio|daniel|felipe|jorge|male|masculin/i

function pickVoice(): SpeechSynthesisVoice | undefined {
  if (typeof speechSynthesis === 'undefined') return undefined
  const v = speechSynthesis.getVoices().filter(x => x.lang?.toLowerCase().startsWith('pt'))
  const br = v.filter(x => /br/i.test(x.lang))
  const pool = br.length ? br : v
  const score = (x: SpeechSynthesisVoice) =>
    (/natural|neural|online/i.test(x.name) ? 4 : 0) + (FEMALE.test(x.name) ? 3 : 0) - (MALE.test(x.name) ? 5 : 0) + (x.localService ? 0 : 1)
  return [...pool].sort((a, b) => score(b) - score(a))[0]
}

function speakSentence(text: string, my: number): Promise<void> {
  return new Promise(resolve => {
    const { muted, volume } = useNarration.getState()
    const done = () => resolve()
    if (muted || typeof speechSynthesis === 'undefined') { setTimeout(done, estimate(text)); return }
    try {
      const u = new SpeechSynthesisUtterance(forSpeech(text))
      u.lang = 'pt-BR'
      u.volume = volume
      u.rate = 1.02
      u.pitch = 1.08 // um pouco mais aguda e viva: menos "robótica"
      const voice = pickVoice()
      if (voice) u.voice = voice
      let finished = false
      const end = () => { if (!finished) { finished = true; done() } }
      u.onend = end
      u.onerror = end
      setTimeout(end, estimate(text) * 2.5) // segurança: se onend nunca vier
      if (my === token) speechSynthesis.speak(u)
      else end()
    } catch { setTimeout(done, estimate(text)) }
  })
}

async function playMp3(url: string, sentences: string[], my: number): Promise<boolean> {
  return new Promise(resolve => {
    const a = new Audio(url)
    a.volume = useNarration.getState().volume
    curAudio = a
    a.onerror = () => resolve(false)
    a.onloadedmetadata = () => {
      // legendas proporcionais ao tamanho de cada frase
      const total = sentences.reduce((n, s) => n + s.length, 0)
      let acc = 0
      sentences.forEach((s, i) => {
        const at = (acc / total) * a.duration * 1000
        acc += s.length
        setTimeout(() => { if (my === token) setIndex(i) }, at)
      })
    }
    a.onended = () => resolve(true)
    a.play().catch(() => resolve(false))
  })
}

function setIndex(i: number) {
  const c = useNarration.getState().current
  if (c) useNarration.setState({ current: { ...c, index: i } })
}

export function stopNarration() {
  token++
  curAudio?.pause()
  curAudio = null
  if (typeof speechSynthesis !== 'undefined') try { speechSynthesis.cancel() } catch { /* ignora */ }
  useNarration.setState({ current: null })
}

/** Toca texto livre (ex.: anúncio de chamada). Retorna quando termina ou é interrompido. */
export async function playText(id: string, sentences: readonly string[]) {
  stopNarration()
  const my = token
  useNarration.setState({ current: { id, sentences: [...sentences], index: 0 } })
  await loadManifest()
  if (my !== token) return
  if (!useNarration.getState().muted && manifest?.has(id)) {
    if (await playMp3(`/imersao/audio/narracao/${id}.mp3`, [...sentences], my)) { if (my === token) useNarration.setState({ current: null }); return }
  }
  for (let i = 0; i < sentences.length; i++) {
    if (my !== token) return
    setIndex(i)
    await speakSentence(sentences[i], my)
  }
  if (my === token) setTimeout(() => { if (my === token) useNarration.setState({ current: null }) }, 1200)
}

export function narrate(key: NarrationKey, opts: { once?: boolean } = {}) {
  if (opts.once && played.has(key)) return
  played.add(key)
  void playText(key, NARRATIONS[key])
}

export const resetNarrationMemory = () => played.clear()

const pause = (ms: number) => new Promise<void>(r => setTimeout(r, ms))

/**
 * Anúncio do painel: bip (feito pelo chamador), "Senha D 3", pausa, "Guichê 1" — falado devagar, com a voz neural
 * (MP3 `senha-D3` e `local-<setor>`; sem arquivo, voz do navegador). Depois, a NARRAÇÃO diz para onde ir.
 */
export async function announceCall(code: string, sectorId: string, speech: { nome?: { text: string; id: string }; senha: string; local: string }, subtitle: string, guidance: string) {
  stopNarration()
  const my = token
  useNarration.setState({ current: { id: 'anuncio', sentences: [subtitle], index: 0 } })
  await loadManifest()
  if (my !== token) return
  const parts: [string, string][] = [[`senha-${code}`, speech.senha], [`local-${sectorId}`, speech.local]]
  if (speech.nome?.id) parts.unshift([`nome-${speech.nome.id}`, speech.nome.text]) // o painel fala o nome primeiro
  for (const [id, text] of parts) {
    if (my !== token) return
    let ok = false
    if (!useNarration.getState().muted && manifest?.has(id)) ok = await playMp3(`/imersao/audio/narracao/${id}.mp3`, [subtitle], my)
    if (!ok) await speakSentence(text, my)
    await pause(450)
  }
  if (my !== token) return
  if (guidance) await playText(`dirija-${sectorId}`, [guidance])
}
