import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "SuportHub · Intelite", template: "%s · SuportHub" },
  description: "SuportHub: atualização de apps, repositório do suporte, feedback da equipe e experiência 3D do Atendimento Inteligente — Intelite Tecnologia.",
  applicationName: "SuportHub",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // respeita o entalhe e a barra de gestos (safe-area no CSS)
  themeColor: "#050507",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={GeistSans.variable}>
      <body>{children}</body>
    </html>
  );
}
