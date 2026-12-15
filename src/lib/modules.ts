import type { IconName } from "@/components/ui";

/**
 * Registro único dos módulos do SuportHub: o hub, a navegação e os testes leem daqui.
 * Para criar um módulo novo: pasta em src/modules/<chave>, rota em src/app, API em src/app/api/<chave> e uma entrada abaixo.
 *  - "public": qualquer pessoa abre (o cliente final usa).
 *  - "login": exige conta da equipe.
 */
export interface HubModule {
  key: "atualizacao" | "repositorio" | "feedback" | "imersao";
  href: string;
  title: string;
  summary: string;
  icon: IconName;
  access: "public" | "login";
  action: string;
}

export const MODULES: HubModule[] = [
  {
    key: "atualizacao",
    href: "/atualizacao",
    title: "Atualização de apps",
    summary: "Passo a passo em texto e vídeo para o cliente atualizar o Atendimento Inteligente no Mini PC, com conferência da tela por foto.",
    icon: "refresh",
    access: "public",
    action: "Abrir o tutorial",
  },
  {
    key: "repositorio",
    href: "/repositorio",
    title: "Repositório",
    summary: "APKs, documentos, imagens e tutoriais do suporte, além de links e mensagens prontas para copiar.",
    icon: "folder",
    access: "public",
    action: "Abrir o repositório",
  },
  {
    key: "feedback",
    href: "/feedback",
    title: "Feedback",
    summary: "Avaliações entre colegas, com envio anônimo, e indicadores de desempenho por setor.",
    icon: "message",
    access: "login",
    action: "Abrir o feedback",
  },
  {
    key: "imersao",
    href: "/imersao",
    title: "Imersão AI",
    summary: "Simulador 3D da jornada do paciente numa clínica que usa o Atendimento Inteligente: totem, painel, recepção e relatórios.",
    icon: "cube",
    access: "public",
    action: "Entrar na experiência",
  },
];
