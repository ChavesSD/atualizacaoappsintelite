import type { Category, Sector } from './types'

/** Configuração padrão da experiência. Fonte: tela do totem real (Atendimento Médico = A [comum], Médico Preferencial = P). */
export interface ExperienceConfig {
  categories: Category[]
  sectors: Sector[]
  /** quantas senhas "à frente" do jogador antes da sua chamada (demonstrativo) */
  demoQueueAhead: number
  /** tempo simulado (ms) entre eventos automáticos de chamada */
  callDelayMs: number
}

export const defaultConfig: ExperienceConfig = {
  categories: [
    { id: 'medico', label: 'Atendimento Médico', letter: 'A', priority: false, color: '#3F85C9' },
    { id: 'preferencial', label: 'Médico Preferencial', letter: 'P', priority: true, color: '#093963' },
    { id: 'exames', label: 'Exames', letter: 'X', priority: false, color: '#0E8A7D' },
  ],
  sectors: [
    { id: 'recepcao', label: 'Recepção — Guichê 1', kind: 'reception' },
    { id: 'consultorio2', label: 'Consultório 02', kind: 'doctor' },
    { id: 'coleta', label: 'Sala de Coleta', kind: 'exam' },
    { id: 'exames', label: 'Sala de Exames', kind: 'exam' },
    { id: 'complementar', label: 'Atendimento Complementar', kind: 'service' },
  ],
  demoQueueAhead: 2,
  callDelayMs: 4000,
}
