import { useGame } from './store'

/** Ação do botão E / botão de interação no celular, conforme o objeto próximo e o estado da jornada. */
export function interact() {
  const g = useGame.getState()
  if (g.modal) return
  if (g.nearby === 'totem') {
    if (g.sim.status === 'arrived') g.openModal('totem')
    else if (g.ticket && !g.ticketTaken) g.takeTicket()
    else g.say('Você já retirou sua senha. Acompanhe a chamada no painel.')
  } else if (g.nearby === 'reception') {
    if (g.calling === 'recepcao') g.openModal('reception')
    else if (g.sim.status === 'arrived') g.say('Primeiro retire sua senha no totem.')
    else g.say('Aguarde sua senha ser chamada no painel.')
  } else if (g.nearby === 'doctor') {
    if (g.calling === 'consultorio2' || g.sim.status === 'in_consultation') g.openModal('doctor')
    else g.say('Aguarde sua chamada para o consultório no painel.')
  } else if (g.nearby === 'exam') {
    if (g.calling === 'coleta' || g.calling === 'complementar') g.openModal('exam')
    else g.say('Este setor atende apenas pacientes encaminhados e chamados.')
  } else if (g.nearby === 'exit') {
    if (g.sim.status === 'discharged') g.depart()
    else g.say('Finalize seu atendimento antes de sair.')
  } else if (g.nearby === 'seat') {
    if (g.seated) g.stand()
    else g.sit()
  } else if (g.nearby === 'cafe') {
    g.say('☕ Você serviu um cafezinho e pegou um biscoito. Tudo bem organizado!')
  } else if (g.nearby === 'wc') {
    g.say('Banheiro acessível, com barras de apoio e porta larga.')
  } else if (g.nearby === 'tech') {
    g.openModal('tech')
  } else if (g.nearby === 'panel') {
    g.say(g.ticket ? `Sua senha é ${g.ticket.code}. Fique atento às chamadas.` : 'A TV do painel exibe as senhas chamadas.')
  }
}
