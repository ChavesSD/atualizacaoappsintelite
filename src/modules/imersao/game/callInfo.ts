import { defaultConfig } from '../core/config'
import type { CallRecord } from '../core/types'

/**
 * Como uma chamada é apresentada (painel e totem). Segue o layout real do painel do app (captura painel-tela.webp):
 * serviço (pílula), SENHA e GUICHÊ. Para consultório e salas usa o rótulo do local no lugar de "GUICHÊ".
 * APROXIMAÇÃO: o texto falado e a animação exata ainda serão conferidos no Mini PC.
 */
export interface CallView { name?: string; code: string; service: string; placeLabel: string; placeValue: string; spoken: string }

export function callView(c: CallRecord): CallView {
  const v = baseView(c)
  return c.name ? { ...v, name: c.name } : v
}

function baseView(c: CallRecord): CallView {
  const cat = defaultConfig.categories.find(k => k.letter === c.ticketCode[0])
  const service = (cat?.label ?? 'Atendimento').toUpperCase()
  switch (c.sectorId) {
    case 'recepcao': return { code: c.ticketCode, service, placeLabel: 'GUICHÊ', placeValue: '1', spoken: `Senha ${spell(c.ticketCode)}, guichê 1` }
    case 'recepcao2': return { code: c.ticketCode, service, placeLabel: 'GUICHÊ', placeValue: '2', spoken: `Senha ${spell(c.ticketCode)}, guichê 2` }
    case 'consultorio2': return { code: c.ticketCode, service, placeLabel: 'CONSULTÓRIO', placeValue: '02', spoken: `Senha ${spell(c.ticketCode)}, consultório 2` }
    case 'coleta': return { code: c.ticketCode, service: 'EXAMES', placeLabel: 'SALA', placeValue: 'COLETA', spoken: `Senha ${spell(c.ticketCode)}, sala de coleta` }
    case 'exames': return { code: c.ticketCode, service: 'EXAMES', placeLabel: 'SALA', placeValue: 'EXAMES', spoken: `Senha ${spell(c.ticketCode)}, sala de exames` }
    default: return { code: c.ticketCode, service: 'COMPLEMENTAR', placeLabel: 'SALA', placeValue: 'COMPL.', spoken: `Senha ${spell(c.ticketCode)}, atendimento complementar` }
  }
}

/** Primeiro nome, com inicial maiúscula ("joão silva" → "João"). */
export function firstName(full: string): string {
  const w = full.trim().split(/\s+/)[0] ?? ''
  return w ? w[0].toLocaleUpperCase('pt-BR') + w.slice(1).toLocaleLowerCase('pt-BR') : ''
}

/** Identificador do MP3 do nome (sem acentos, minúsculo). */
export const nameSlug = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '')

/** "D2" → "D 2" (a voz lê letra e número separados). */
function spell(code: string) { return code.replace(/([A-Z])(\d+)/, '$1 $2') }

/** Texto falado do local ("Guichê 1") e da senha ("Senha D 3"), em duas falas separadas, como no painel. */
export function callSpeech(c: CallRecord) {
  const place: Record<string, string> = { recepcao: 'Guichê 1', recepcao2: 'Guichê 2', consultorio2: 'Consultório 2', coleta: 'Sala de coleta', exames: 'Sala de exames', complementar: 'Atendimento complementar' }
  return { nome: c.name ? { text: c.name, id: nameSlug(c.name) } : undefined, senha: `Senha ${spell(c.ticketCode)}`, local: place[c.sectorId] ?? c.sectorId }
}

/** Orientação dita pela NARRAÇÃO (não pelo painel) depois da chamada. */
export const GUIDANCE: Record<string, string> = {
  recepcao: 'Sua senha foi chamada. Dirija-se à recepção, guichê 1.',
  consultorio2: 'Sua vez! Dirija-se ao consultório 2.',
  coleta: 'Sua senha foi chamada. Dirija-se à sala de coleta.',
  exames: 'Sua senha foi chamada. Dirija-se à sala de exames.',
  complementar: 'Sua senha foi chamada. Dirija-se ao atendimento complementar.',
}
