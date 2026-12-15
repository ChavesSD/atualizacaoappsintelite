import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Vox } from '../voxel/Vox'
import { useGame } from './store'
import { callView } from './callInfo'

/**
 * TV do painel de chamadas, presa ao teto por um suporte, de frente para a sala de espera (tela voltada para +z).
 * A tela repete o layout real do painel do app (captura `painel-tela.webp`): vídeo institucional à esquerda e faixa de
 * notícias; à direita logo, data/hora, serviço, SENHA e GUICHÊ. A cada chamada a senha pisca.
 */
const W = 1280, H = 720
const TEAL = '#42b4c4', CARD = '#1f5560'

function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) {
  g.fillStyle = fill
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fill()
}

function draw(g: CanvasRenderingContext2D, bg: HTMLImageElement | null, video: HTMLVideoElement | null, now: Date, call: ReturnType<typeof callView> | null, hist: string[], hide: boolean) {
  g.fillStyle = TEAL; g.fillRect(0, 0, W, H)
  // vídeo institucional (recorte da captura real) + faixa de notícias
  const vx = 13, vy = 12, vw = 990, vh = 548
  rr(g, vx, vy, vw, vh, 14, '#0b1a33')
  if (video && video.readyState >= 2 && video.videoWidth) {
    // vídeo da campanha Intelite, preenchendo a área (corte central, como "cover")
    const k = Math.max(vw / video.videoWidth, vh / video.videoHeight)
    const sw = vw / k, sh = vh / k
    g.save(); g.beginPath(); g.roundRect(vx, vy, vw, vh, 14); g.clip()
    g.drawImage(video, (video.videoWidth - sw) / 2, (video.videoHeight - sh) / 2, sw, sh, vx, vy, vw, vh)
    g.restore()
  } else if (bg) g.drawImage(bg, 18, 17, 1380, 770, vx, vy, vw, vh)
  rr(g, vx, 577, vw, 131, 14, CARD)
  g.fillStyle = '#d6f3f7'; g.font = '600 26px VT323, monospace'; g.textAlign = 'left'
  g.fillText(hist.length ? 'ÚLTIMAS CHAMADAS: ' + hist.join('   •   ') : 'Bem-vindo! Retire sua senha no totem e aguarde ser chamado.', vx + 20, 650)
  // coluna direita
  const cx = 1017, cw = 250
  g.textAlign = 'center'
  g.fillStyle = '#fff'; g.font = '700 22px VT323, monospace'
  g.fillText('Atendimento Inteligente', cx + cw / 2, 36)
  g.font = '18px VT323, monospace'; g.fillStyle = '#d6f3f7'; g.fillText('V 1.19', cx + cw / 2, 56)
  rr(g, cx, 62, cw, 100, 14, '#2a6f7b')
  g.fillStyle = '#3f85c9'; g.fillRect(cx, 62, cw, 26)
  g.fillStyle = '#fff'; g.font = '700 22px VT323, monospace'
  const d = now.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/\./g, '').toUpperCase().replace(/ DE /g, ' ')
  g.fillText(d, cx + cw / 2, 82)
  g.font = '700 34px VT323, monospace'
  g.fillText(now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), cx + cw / 2, 122)
  g.font = '18px VT323, monospace'; g.fillStyle = '#bfe5ea'; g.fillText('28°  ·  US$ 5,40  EUR 5,85', cx + cw / 2, 150)
  rr(g, cx, 172, cw, 66, 14, '#3f85c9')
  g.fillStyle = '#fff'; g.font = '700 26px VT323, monospace'
  g.fillText(call ? call.service : 'AGUARDANDO', cx + cw / 2, 214)
  rr(g, cx, 250, cw, 230, 14, CARD)
  g.fillStyle = '#9fd8df'; g.font = '700 24px VT323, monospace'; g.fillText('SENHA', cx + cw / 2, 290)
  g.fillStyle = hide ? CARD : '#fff'; g.font = '700 110px VT323, monospace'
  g.fillText(call ? call.code : '--', cx + cw / 2, 400)
  if (call?.name) { g.fillStyle = hide ? CARD : '#ffe27a'; g.font = '700 34px VT323, monospace'; g.fillText(call.name.toUpperCase().slice(0, 14), cx + cw / 2, 450) }
  rr(g, cx, 492, cw, 216, 14, CARD)
  g.fillStyle = '#9fd8df'; g.font = '700 24px VT323, monospace'; g.fillText(call ? call.placeLabel : 'GUICHÊ', cx + cw / 2, 530)
  g.fillStyle = hide ? CARD : '#fff'; g.font = `700 ${call && call.placeValue.length > 2 ? 54 : 110}px VT323, monospace`
  g.fillText(call ? call.placeValue : '-', cx + cw / 2, call && call.placeValue.length > 2 ? 620 : 640)
}

export function CeilingTv() {
  const calls = useGame(s => s.calls)
  const cur = calls.at(-1)
  const view = cur ? callView(cur) : null
  const hist = useMemo(() => calls.slice(0, -1).slice(-4).reverse().map(c => `${c.ticketCode}`), [calls])
  const bgRef = useRef<HTMLImageElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvas = useMemo(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c }, [])
  const tex = useMemo(() => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t }, [canvas])
  const flashStart = useRef(0)
  const last = useRef(0)
  const dirty = useRef(true)

  useEffect(() => {
    const img = new Image()
    img.onload = () => { bgRef.current = img; dirty.current = true }
    img.src = '/app-screens/painel-tela.webp'
  }, [])
  // vídeo institucional da Intelite em loop (sem som: a música e a narração têm prioridade)
  useEffect(() => {
    // Sem vídeo para quem pediu menos movimento ou economia de dados (o painel mostra só a imagem de fundo).
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || conn?.saveData) return
    const v = document.createElement('video')
    v.src = '/imersao/media/campanha-intelite.mp4'
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'metadata'
    const play = () => { void v.play().catch(() => { /* autoplay bloqueado: tenta de novo no primeiro clique */ }) }
    play()
    window.addEventListener('pointerdown', play, { once: true })
    window.addEventListener('keydown', play, { once: true })
    videoRef.current = v
    return () => { v.pause(); v.removeAttribute('src'); v.load(); videoRef.current = null; window.removeEventListener('pointerdown', play); window.removeEventListener('keydown', play) }
  }, [])
  useEffect(() => { flashStart.current = performance.now(); dirty.current = true }, [calls.length])

  useFrame(() => {
    const t = performance.now()
    const flashing = !!view && t - flashStart.current < 4500
    const playing = !!videoRef.current && !videoRef.current.paused
    if (!dirty.current && !flashing && t - last.current < (playing ? 40 : 1000)) return
    last.current = t
    dirty.current = false
    const hide = flashing && Math.floor((t - flashStart.current) / 400) % 2 === 1
    const g = canvas.getContext('2d')!
    draw(g, bgRef.current, videoRef.current, new Date(), view, hist, hide)
    tex.needsUpdate = true
  })

  return (
    <group position={[-1.5, 2.45, 1.5]}>
      {/* suporte de teto: placa, haste e braço */}
      <Vox p={[0, 0.75, 0]} s={[0.5, 0.04, 0.34]} t="metal" c="#59616d" />
      <Vox p={[0, 0.64, 0]} s={[0.1, 0.22, 0.1]} t="metal" c="#9aa5b1" />
      <Vox p={[0, 0.52, -0.04]} s={[0.4, 0.06, 0.1]} t="metal" c="#59616d" />
      {/* TV */}
      <Vox p={[0, 0, 0]} s={[1.98, 1.15, 0.08]} t="solid" c="#15181d" />
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={[1.9, 1.07]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  )
}
