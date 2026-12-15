/** Definição dos 4 personagens jogáveis. O modelo é procedural (Character.tsx); trocar por GLB depois mantém estes ids. */
export interface CharacterDef {
  id: 'homem' | 'mulher' | 'idoso' | 'idosa'
  name: string
  desc: string
  skin: string
  hair: string
  shirt: string
  pants: string
  height: number
  stoop: number // inclinação do tronco (rad)
  hairStyle: 'short' | 'long' | 'bun' | 'bald'
  glasses: boolean
  cane: boolean
  /** gênero visual: ajusta ombros/quadril */
  build: 'm' | 'f'
  /** jaleco: camisa mais longa e mangas compridas */
  coat?: boolean
  longSleeves?: boolean
  /** logo da Intelite no peito esquerdo (uniforme do técnico) */
  logo?: boolean
}

export const CHARACTERS: CharacterDef[] = [
  { id: 'homem', name: 'Carlos', desc: 'Homem adulto, meia-idade', skin: '#d9a77f', hair: '#3b2a20', shirt: '#4b6f9c', pants: '#2f3a4a', height: 1.0, stoop: 0, hairStyle: 'short', glasses: false, cane: false, build: 'm' },
  { id: 'mulher', name: 'Marina', desc: 'Mulher adulta, meia-idade', skin: '#c58c6a', hair: '#2a1b16', shirt: '#b5586b', pants: '#3d3a48', height: 0.94, stoop: 0, hairStyle: 'long', glasses: false, cane: false, build: 'f' },
  { id: 'idoso', name: 'Seu Antônio', desc: 'Senhor idoso', skin: '#e0b99a', hair: '#d9d9d9', shirt: '#7b8f6a', pants: '#4a4a4a', height: 0.95, stoop: 0.18, hairStyle: 'bald', glasses: true, cane: true, build: 'm' },
  { id: 'idosa', name: 'Dona Lúcia', desc: 'Senhora idosa', skin: '#e3bf9f', hair: '#e6e6e6', shirt: '#7c6aa8', pants: '#45414f', height: 0.9, stoop: 0.15, hairStyle: 'bun', glasses: true, cane: false, build: 'f' },
]

export type CharacterId = CharacterDef['id']
export const getCharacter = (id: CharacterId) => CHARACTERS.find(c => c.id === id) ?? CHARACTERS[0]
