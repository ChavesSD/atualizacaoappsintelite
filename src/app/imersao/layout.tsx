import type { Metadata, Viewport } from "next";
import "@fontsource/vt323/latin-400.css";
import "@fontsource/vt323/latin-ext-400.css";
import "@fontsource/press-start-2p/latin-400.css";
import "@fontsource/press-start-2p/latin-ext-400.css";
import "@/modules/imersao/imersao.css";

export const metadata: Metadata = {
  title: "Imersão AI",
  description: "Experiência 3D interativa que mostra como funciona o Atendimento Inteligente da Intelite Tecnologia.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#07121f" };

/** Tela cheia, fora da moldura do hub. Todo o estilo do jogo vale só dentro de .imersao-root. */
export default function ImersaoLayout({ children }: { children: React.ReactNode }) {
  return <div className="imersao-root">{children}</div>;
}
