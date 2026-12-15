/**
 * Biblioteca de narrações (editável, sem tocar na lógica). Cada fala é uma lista de frases:
 * as legendas avançam frase a frase, sincronizadas com a voz.
 * Áudios pré-gerados (Azure AI Speech ou similar): salvar em public/imersao/audio/narracao/<chave>.mp3
 * e listar a chave em public/imersao/audio/manifest.json. Sem arquivo, usa a voz do navegador.
 */
export const NARRATIONS = {
  intro: [
    'Bem-vindo à experiência Atendimento Inteligente, da Intelite Tecnologia.',
    'Você está prestes a conhecer uma nova maneira de organizar e transformar o atendimento em clínicas e estabelecimentos de saúde.',
    'Com soluções inteligentes de autoatendimento, gerenciamento de filas, chamadas eletrônicas e monitoramento operacional, é possível proporcionar mais organização, agilidade, autonomia e conforto para os pacientes.',
    'Mas como tudo isso funciona na prática?',
    'Nesta experiência, você será o protagonista de uma jornada completa dentro de uma clínica.',
    'Desde a chegada, passando pela retirada da senha, recepção, consulta e possíveis encaminhamentos, até a finalização do atendimento.',
    'Ao mesmo tempo, você descobrirá como cada etapa é integrada e como todas as informações podem ser transformadas em indicadores para ajudar os gestores a tomar decisões melhores.',
    'Prepare-se para conhecer o Atendimento Inteligente na prática.',
  ],
  personagem: ['Escolha o personagem que vai viver essa jornada. Gire o modelo para observá-lo e, quando estiver pronto, confirme.'],
  controles: ['Use as teclas W, A, S e D para andar, Shift para correr, e a tecla E para interagir com equipamentos e pessoas.'],
  chegada: [
    'Você acaba de chegar à clínica.',
    'Antes de seguir para o atendimento, vamos conhecer o primeiro equipamento que faz parte dessa jornada: o totem de autoatendimento.',
  ],
  totem: [
    'Agora você está utilizando o totem de autoatendimento.',
    'Esse equipamento permite que o próprio paciente selecione o tipo de atendimento desejado e retire sua senha de maneira rápida e organizada.',
  ],
  senha: ['Pronto! Sua senha foi impressa. Acompanhe a chamada no painel eletrônico.'],
  recepcao: [
    'Na recepção, o profissional realiza a identificação do paciente e confirma as informações necessárias para dar continuidade ao atendimento.',
    'Todas essas etapas podem ser registradas e acompanhadas pelo sistema, proporcionando maior controle sobre o fluxo de pessoas.',
  ],
  consulta: ['Na consulta, o médico registra o atendimento e decide o próximo passo. Cada decisão gera novos eventos no sistema.'],
  encaminhamento: ['O médico fez um encaminhamento. O sistema registra a solicitação e o paciente aguarda a chamada no painel para o próximo setor.'],
  exames: ['Neste setor, o paciente é chamado pelo painel e o atendimento é registrado. Em seguida, ele pode voltar ao médico.'],
  finalizacao: [
    'Seu atendimento foi finalizado!',
    'Esperamos que sua experiência tenha sido positiva. Obrigado por utilizar os serviços da nossa clínica. Siga até a saída.',
  ],
  gestor: [
    'Você acabou de vivenciar como funciona o Atendimento Inteligente da Intelite Tecnologia.',
    'Cada etapa da jornada foi organizada, registrada e integrada.',
    'Mas existe outro lado dessa experiência: a gestão.',
  ],
  painelGestor: ['Aqui o gestor enxerga o que aconteceu: tempos de espera, atendimentos por setor e encaminhamentos. Com isso é possível identificar gargalos e melhorar a experiência dos pacientes.'],
} as const

export type NarrationKey = keyof typeof NARRATIONS
