import { useGame } from '../game/store'
import { Icon } from '@/components/ui'

/**
 * Créditos e apresentação institucional. Usa apenas informações da apresentação comercial da Intelite.
 * Sites e contatos fornecidos pela Intelite.
 */
const INSTITUTIONAL = {
  slogan: 'Transformando o atendimento por meio da tecnologia e da inteligência.',
  about: 'Empresa de atuação nacional, com time dinâmico, processos ágeis, foco em inovação e aperfeiçoamento contínuo. Oferece vantagens competitivas aos clientes por meio de produtos que unem qualidade, segurança, confidencialidade e inteligência.',
  websites: [
    { label: 'intelite.com.br', url: 'https://intelite.com.br/' },
    { label: 'atendimentointeligente.com.br', url: 'https://atendimentointeligente.com.br/' },
  ],
  contacts: [
    { label: '(83) 3512-5222', url: 'tel:+558335125222', icon: 'phone2' },
    { label: 'intelitetecnologia@gmail.com', url: 'mailto:intelitetecnologia@gmail.com', icon: 'mail' },
  ],
  social: '@intelitetecnologia',
}

const BENEFITS = [
  ['Menos filas', 'Reduza as filas de forma organizada.'],
  ['Menos espera', 'Otimize o tempo de recepcionistas e atendentes.'],
  ['Menos estresse', 'Reduza o estresse dos clientes.'],
  ['+ Experiência', 'Proporcione uma experiência profissional e organizada.'],
]

export default function CreditsScreen() {
  const { reset, showDashboard } = useGame()
  return (
    <main className="h-full overflow-auto bg-gradient-to-br from-[#07121f] to-[#093963] p-6">
      <div className="mx-auto max-w-3xl text-center">
        <img src="/brand/logo-intelite.webp" alt="Intelite Tecnologia" className="mx-auto mt-6 h-12" />
        <h1 className="mt-6 text-3xl font-black">INTELITE TECNOLOGIA</h1>
        <p className="mt-2 text-lg text-sky-300">{INSTITUTIONAL.slogan}</p>
        <p className="mx-auto mt-6 max-w-2xl text-slate-300">{INSTITUTIONAL.about}</p>

        <div className="mt-8 flex items-center justify-center gap-4 rounded-2xl bg-white/10 p-5">
          <img src="/brand/logo-atendimento-inteligente.png" alt="Atendimento Inteligente" className="h-12" />
          <p className="text-left text-sm text-slate-200">O Atendimento Inteligente é uma solução completa para otimizar a gestão de filas e aprimorar a experiência dos clientes: autoatendimento, chamadas personalizadas, painéis dinâmicos e gestão em tempo real.</p>
        </div>

        <ul className="mt-6 grid grid-cols-2 gap-3 text-left sm:grid-cols-4">
          {BENEFITS.map(([t, d]) => <li key={t} className="rounded-xl bg-white/10 p-3"><div className="font-bold">{t}</div><div className="text-xs text-slate-300">{d}</div></li>)}
        </ul>

        <div className="mt-8 rounded-2xl bg-white/10 p-5 text-sm">
          <h3 className="font-bold">Fale com a Intelite</h3>
          <ul className="mt-3 flex flex-wrap justify-center gap-3">
            {INSTITUTIONAL.websites.map(w => (
              <li key={w.url}><a href={w.url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#3F85C9] px-4 py-2 font-semibold text-white hover:bg-sky-500"><span className="inline-flex items-center gap-2">{w.label} <Icon name="external" size={14} /></span></a></li>
            ))}
          </ul>
          <ul className="mt-3 flex flex-wrap justify-center gap-3">
            {INSTITUTIONAL.contacts.map(c => (
              <li key={c.url}><a href={c.url} className="inline-flex items-center gap-2 rounded-full border border-white/40 px-4 py-2 font-semibold hover:bg-white/10"><Icon name={c.icon} size={16} /> {c.label}</a></li>
            ))}
          </ul>
          <p className="mt-1 text-slate-300">Redes sociais: {INSTITUTIONAL.social}</p>
        </div>

        <div className="mt-8 text-left text-xs text-slate-400">
          <h3 className="font-bold text-slate-200">Créditos</h3>
          <p className="mt-1">Experiência desenvolvida para a Intelite Tecnologia com React, Three.js, React Three Fiber, Zustand, Recharts e Tailwind CSS.</p>
          <p className="mt-1">Todos os dados são fictícios e a jornada é uma simulação para demonstração: não representa uma clínica real nem se conecta aos equipamentos físicos. Telas do totem e do painel baseadas nas interfaces reais da Intelite. Personagens e cenário gerados por código.</p>
        </div>

        <div className="my-8 flex justify-center gap-3 text-sm font-semibold">
          <button onClick={showDashboard} className="rounded-full border border-white/40 px-6 py-3">Voltar ao painel</button>
          <button onClick={reset} className="rounded-full bg-[#3F85C9] px-6 py-3 font-bold">Jogar novamente</button>
        </div>
      </div>
    </main>
  )
}
