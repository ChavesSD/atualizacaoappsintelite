import { create } from 'zustand'

interface Settings {
  /** Câmera rígida, sem suavização, e giro mais lento. Padrão segue prefers-reduced-motion. */
  reduceMotion: boolean
  setReduceMotion: (v: boolean) => void
}

const read = (): boolean => {
  try {
    const v = localStorage.getItem('ai-reduce-motion')
    if (v !== null) return v === '1'
  } catch { /* ignora */ }
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export const useSettings = create<Settings>(set => ({
  reduceMotion: read(),
  setReduceMotion: v => {
    try { localStorage.setItem('ai-reduce-motion', v ? '1' : '0') } catch { /* ignora */ }
    set({ reduceMotion: v })
  },
}))
