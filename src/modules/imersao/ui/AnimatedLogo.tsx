import type { CSSProperties } from 'react'

/**
 * Logo da Intelite estática com efeito de brilho. O arquivo (branco, 2000×738) tem o ícone à esquerda e o nome à direita:
 * o ícone pulsa com brilho azul e o nome recebe uma faixa de brilho que passa por cima das letras (máscara do próprio logo).
 */
const SRC = '/brand/logo-intelite.webp'

export function AnimatedLogo({ height = 64 }: { height?: number }) {
  const s = height / 560 // px por pixel do arquivo original
  const iconBox: CSSProperties = { width: 560 * s, height: 560 * s }
  const imgStyle = (x: number, y: number): CSSProperties => ({ position: 'absolute', left: -x * s, top: -y * s, width: 2000 * s, maxWidth: 'none', height: 'auto' })
  const textW = 1150 * s
  const textH = 370 * s

  return (
    <div className="al-root" role="img" aria-label="Intelite Tecnologia" style={{ gap: height * 0.12 }}>
      <style>{`
        .al-root { display: inline-flex; align-items: center; }
        .al-icon { position: relative; flex: none; }
        .al-glow { animation: alPulse 3.4s ease-in-out infinite; }
        .al-text { position: relative; flex: none; overflow: hidden; animation: alTextGlow 3.4s ease-in-out infinite; }
        .al-shine { position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgba(130,210,255,.95) 50%, transparent 65%) no-repeat; background-size: 250% 100%;
          animation: alShine 3.6s ease-in-out infinite; mix-blend-mode: screen; }
        @keyframes alPulse { 0%,100% { filter: drop-shadow(0 0 4px rgba(76,155,255,.55)) } 50% { filter: drop-shadow(0 0 12px rgba(120,200,255,.95)) } }
        @keyframes alTextGlow { 0%,100% { filter: drop-shadow(0 0 2px rgba(76,155,255,.4)) } 50% { filter: drop-shadow(0 0 9px rgba(120,200,255,.9)) } }
        @keyframes alShine { 0% { background-position: 130% 0 } 55%,100% { background-position: -30% 0 } }
        @media (prefers-reduced-motion: reduce) { .al-glow, .al-text, .al-shine { animation: none !important } }
      `}</style>

      <div className="al-icon" style={iconBox}>
        <div className="al-glow" style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
          <img src={SRC} alt="" draggable={false} style={imgStyle(0, 60)} />
        </div>
      </div>

      <div className="al-text" style={{ width: textW, height: textH }}>
        <img src={SRC} alt="" draggable={false} style={imgStyle(640, 190)} />
        <div className="al-shine" style={{ WebkitMaskImage: `url(${SRC})`, maskImage: `url(${SRC})`, WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
          WebkitMaskSize: `${2000 * s}px auto`, maskSize: `${2000 * s}px auto`, WebkitMaskPosition: `${-640 * s}px ${-190 * s}px`, maskPosition: `${-640 * s}px ${-190 * s}px` }} />
      </div>
    </div>
  )
}
