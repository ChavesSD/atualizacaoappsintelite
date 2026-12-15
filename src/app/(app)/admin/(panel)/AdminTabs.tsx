"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS: { href: string; label: string; active: (p: string) => boolean }[] = [
  { href: "/admin", label: "Painel", active: (p) => p === "/admin" },
  { href: "/admin/atualizacao", label: "Envios de atualização", active: (p) => p.startsWith("/admin/atualizacao") && !p.startsWith("/admin/atualizacao/conteudo") },
  { href: "/admin/atualizacao/conteudo", label: "Conteúdo do tutorial", active: (p) => p.startsWith("/admin/atualizacao/conteudo") },
  { href: "/admin/usuarios", label: "Usuários", active: (p) => p.startsWith("/admin/usuarios") },
  { href: "/admin/auditoria", label: "Auditoria", active: (p) => p.startsWith("/admin/auditoria") },
];

/** Abas da administração (segundo nível, abaixo da navegação principal). */
export function AdminTabs() {
  const path = usePathname();
  return (
    <nav className="subnav" aria-label="Administração">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.active(path) ? "page" : undefined}>{t.label}</Link>
      ))}
    </nav>
  );
}
