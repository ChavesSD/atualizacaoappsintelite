import { create } from 'zustand'
import { Simulation, type Decision } from '../core/simulation'
import type { CallRecord, SimEvent, Ticket } from '../core/types'
import type { InteractId } from './world'
import { chime } from './audio'
import { announceCall, narrate, resetNarrationMemory, stopNarration } from './narration'
import type { CharacterId } from './characters'
import { callSpeech, firstName, GUIDANCE } from './callInfo'

export type ModalId = InteractId | 'tutorial' | 'pause'

const tutorialSeen = () => { try { return localStorage.getItem('ai-tutorial-seen') === '1' } catch { return false } }

type Screen = 'intro' | 'narrated' | 'select' | 'play' | 'end' | 'dashboard' | 'credits'

interface GameState {
  screen: Screen
  characterId: CharacterId
  sim: Simulation
  events: SimEvent[]
  calls: CallRecord[]
  ticket?: Ticket
  /** a senha impressa já foi retirada da bandeja do totem */
  ticketTaken: boolean
  /** jogador sentado na cadeira da sala de espera */
  seated: boolean
  /** chamada que só acontece depois que o jogador sentar e aguardar */
  pendingCall: string | null
  /** setor para o qual a senha do jogador foi chamada e aguarda comparecimento */
  calling: string | null
  nearby: InteractId | null
  modal: ModalId | null
  objective: string
  toast: string | null
  goNarrated: () => void
  goSelect: () => void
  selectCharacter: (id: CharacterId) => void
  start: () => void
  reset: () => void
  setNearby: (n: InteractId | null) => void
  openModal: (m: ModalId | null) => void
  closeTutorial: (dontShowAgain?: boolean) => void
  say: (msg: string) => void
  issueTicket: (categoryId: string) => void
  takeTicket: () => void
  sit: () => void
  stand: () => void
  completeReception: (form: { nome: string; telefone: string }) => void
  startConsultation: () => void
  decide: (d: Decision) => void
  doExam: () => void
  depart: () => void
  showDashboard: () => void
  showCredits: () => void
}

const fresh = () => new Simulation()
let timers: ReturnType<typeof setTimeout>[] = []
/** Agenda ação da simulação; enquanto o jogo está pausado, a ação espera. */
const later = (fn: () => void, ms: number) => {
  const run = () => {
    if (useGame.getState().modal === 'pause') timers.push(setTimeout(run, 250))
    else fn()
  }
  timers.push(setTimeout(run, ms))
}
let scheduled: string | null = null
let aheadDone = false
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; scheduled = null; aheadDone = false }

const OBJ_TOTEM = 'Dirija-se ao totem e retire sua senha.'

export const useGame = create<GameState>((set, get) => {
  /** Chamada real: gera evento na simulação, atualiza painel, toca sinal e narra. */
  const callTo = (sectorId: string) => {
    const { sim } = get()
    const sector = sim.config.sectors.find(s => s.id === sectorId)!
    const base = sim.call(sectorId)
    // depois que a recepção coletou o nome, as chamadas seguintes dizem o nome do paciente
    const full = sim.events.find(e => e.type === 'reception_completed')?.meta?.nome
    const rec = sectorId !== 'recepcao' && full ? { ...base, name: firstName(String(full)) } : base
    const target = sector.kind === 'reception' ? 'à recepção' : sector.label
    chime()
    setTimeout(() => { void announceCall(rec.ticketCode, sectorId, callSpeech(rec), `${rec.name ? rec.name + ' — ' : ''}Senha ${rec.ticketCode} — ${callSpeech(rec).local}`, GUIDANCE[sectorId] ?? 'Dirija-se ao local indicado.') }, 900)
    set({ events: [...sim.events], calls: [...get().calls, rec], calling: sectorId, objective: `SENHA ${rec.ticketCode} — DIRIJA-SE ${target.toUpperCase()}.` })
  }

  /** Agenda a chamada; só dispara se o jogador estiver sentado. Se levantar antes, a chamada espera ele sentar de novo. */
  /** Chamada de outro paciente (fila à frente do jogador): só painel, voz e registro visual, sem evento da jornada. */
  const aheadCall = (code: string, sectorId: string) => {
    const rec = { ticketCode: code, sectorId, at: Date.now() }
    chime()
    set({ calls: [...get().calls, rec] })
    setTimeout(() => { void announceCall(code, sectorId, callSpeech(rec), `Senha ${code} — ${callSpeech(rec).local}`, '') }, 900)
  }
  const AHEAD_GAP = 7000
  const fire = (sector: string) => {
    if (scheduled === sector) return
    scheduled = sector
    const g0 = get()
    const delay = g0.sim.config.callDelayMs
    // na recepção, os atendentes chamam primeiro as senhas à frente (guichês 1 e 2); depois a do jogador
    let wait = delay
    const t = g0.ticket
    if (sector === 'recepcao' && t && !aheadDone) {
      aheadDone = true
      const letter = t.code[0]
      const ahead = [t.seq - 2, t.seq - 1].filter(n => n >= 1)
      ahead.forEach((n, i) => { later(() => aheadCall(`${letter}${n}`, i % 2 === 0 ? 'recepcao' : 'recepcao2'), delay + i * AHEAD_GAP) })
      wait = delay + ahead.length * AHEAD_GAP
      set({ objective: 'Aguarde sentado: os guichês estão chamando as senhas na ordem.' })
    }
    later(() => {
      scheduled = null
      const g = get()
      if (g.pendingCall !== sector) return
      if (!g.seated) { g.say('Sente-se na cadeira da sala de espera para aguardar a chamada.'); return }
      set({ pendingCall: null })
      callTo(sector)
    }, wait)
  }
  const queueCall = (sector: string) => {
    set({ pendingCall: sector })
    if (get().seated) fire(sector)
  }

  return {
    screen: 'intro',
    characterId: 'homem',
    sim: fresh(),
    events: [],
    calls: [],
    calling: null,
    ticketTaken: false,
    seated: false,
    pendingCall: null,
    nearby: null,
    modal: null,
    objective: OBJ_TOTEM,
    toast: null,
    goNarrated: () => { set({ screen: 'narrated' }); narrate('intro') },
    goSelect: () => { set({ screen: 'select' }); narrate('personagem') },
    selectCharacter: id => set({ characterId: id }),
    start: () => {
      clearTimers()
      resetNarrationMemory()
      const seen = tutorialSeen()
      const sim = fresh()
      sim.arrive()
      set({ screen: 'play', sim, events: [...sim.events], calls: [], ticket: undefined, ticketTaken: false, seated: false, pendingCall: null, calling: null, modal: seen ? null : 'tutorial', toast: null, objective: OBJ_TOTEM })
      if (seen) narrate('chegada')
    },
    reset: () => { clearTimers(); stopNarration(); set({ screen: 'intro', sim: fresh(), events: [], calls: [], ticket: undefined, ticketTaken: false, seated: false, pendingCall: null, calling: null, modal: null }) },
    setNearby: n => { if (get().nearby !== n) set({ nearby: n }) },
    closeTutorial: dontShow => {
      if (dontShow) { try { localStorage.setItem('ai-tutorial-seen', '1') } catch { /* ignora */ } }
      const first = !get().events.some(e => e.type === 'ticket_requested') && get().modal === 'tutorial'
      set({ modal: null })
      if (first && get().sim.status === 'arrived') narrate('chegada', { once: true })
    },
    openModal: m => {
      set({ modal: m })
      const key = ({ totem: 'totem', reception: 'recepcao', doctor: 'consulta', exam: 'exames' } as const)[m as 'totem']
      if (key) narrate(key, { once: true })
    },
    say: msg => { set({ toast: msg }); later(() => { if (get().toast === msg) set({ toast: null }) }, 3500) },
    issueTicket: categoryId => {
      const { sim } = get()
      if (sim.status !== 'arrived') return
      const ticket = sim.issueTicket(categoryId)
      set({ ticket, ticketTaken: false, events: [...sim.events], objective: 'Pegue sua senha na bandeja do totem (E). Depois sente-se na sala de espera (E).' })
      narrate('senha')
      queueCall('recepcao')
    },
    takeTicket: () => {
      const { ticket, ticketTaken, calling } = get()
      if (!ticket || ticketTaken) return
      set({ ticketTaken: true, objective: calling ? get().objective : 'Sente-se em uma cadeira da sala de espera (E) e aguarde a chamada no painel.' })
      get().say(`Você pegou a senha ${ticket.code}.`)
    },
    sit: () => {
      const g = get()
      if (g.seated) return
      if (!g.ticketTaken) { g.say(g.ticket ? 'Pegue sua senha na bandeja do totem antes de sentar.' : 'Retire sua senha no totem antes de aguardar.'); return }
      set({ seated: true })
      if (g.pendingCall) { g.say('Você sentou. Aguarde a chamada no painel…'); fire(g.pendingCall) }
      else g.say('Você sentou. Pressione E ou ande para levantar.')
    },
    stand: () => set({ seated: false }),
    completeReception: form => {
      const { sim } = get()
      sim.startReception()
      sim.completeReception(form)
      set({ events: [...sim.events], calling: null, modal: null, objective: 'Retorne à sala de espera, sente-se (E) e aguarde a chamada médica no painel.' })
      queueCall('consultorio2')
    },
    startConsultation: () => {
      const { sim } = get()
      if (sim.status === 'waiting_doctor') sim.startConsultation()
      set({ events: [...sim.events], calling: null })
    },
    /** Decisão do médico: altera o fluxo e registra os eventos correspondentes. */
    decide: d => {
      const { sim } = get()
      sim.completeConsultation()
      if (d === 'finish') {
        sim.decide('finish')
        set({ events: [...sim.events], modal: null, calling: null, objective: 'Atendimento finalizado! Caminhe até a saída da clínica.' })
        narrate('finalizacao')
        return
      }
      const target = d === 'exam' ? 'coleta' : 'complementar'
      sim.decide(d, target)
      narrate('encaminhamento')
      set({ events: [...sim.events], modal: null, calling: null, objective: d === 'exam' ? 'Exames solicitados. Sente-se na sala de espera (E) e aguarde a chamada no painel.' : 'Encaminhamento registrado. Sente-se na sala de espera (E) e aguarde a chamada no painel.' })
      queueCall(target)
    },
    /** Atendimento no setor de exames/complementar, depois retorna ao ponto de decisão. */
    doExam: () => {
      const { sim, calling } = get()
      if (!calling) return
      sim.startExam(calling)
      set({ events: [...sim.events] })
      later(() => {
        sim.completeExam(calling)
        set({ events: [...sim.events], calling: null, modal: null, objective: 'Procedimento concluído. Retorne ao Consultório 02 para falar com o médico.' })
      }, 3500)
    },
    showCredits: () => { stopNarration(); set({ screen: 'credits' }) },
    showDashboard: () => { set({ screen: 'dashboard' }); narrate('painelGestor') },
    depart: () => {
      const { sim } = get()
      sim.depart()
      set({ events: [...sim.events], screen: 'end', modal: null, objective: '' })
      narrate('gestor')
    },
  }
})

if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined') (window as unknown as { __game: typeof useGame }).__game = useGame
