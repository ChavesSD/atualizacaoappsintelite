import type { Metadata } from "next";
import "@/modules/atualizacao/atualizacao.css";

export const metadata: Metadata = {
  title: { absolute: "Quer atualizar seu app Intelite?" },
  description: "Atualize o aplicativo Atendimento Inteligente (totem e painel de chamadas) com passo a passo em texto e vídeo — Intelite Tecnologia.",
};

export default function AtualizacaoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
