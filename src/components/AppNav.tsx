"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui";
import { MODULES } from "@/lib/modules";
import { api } from "@/lib/client-api";

export interface NavUser {
  name: string;
  role: "ADMIN" | "SUPERVISOR" | "EMPLOYEE";
  /** Senha provisória: só “Minha conta” e “Sair” ficam disponíveis. */
  mustChange?: boolean;
}

/** Navegação única do SuportHub: o mesmo cabeçalho no hub, no admin e nos módulos autenticados. */
export function AppNav({ user }: { user: NavUser | null }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]); // fecha o menu ao navegar
  const staff = user?.role === "ADMIN" || user?.role === "SUPERVISOR";
  const on = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

  async function logout() {
    try {
      await api("/api/auth/logout", { method: "POST" });
    } finally {
      window.location.href = "/login";
    }
  }

  return (
    <nav className="app-nav" aria-label="Principal">
      <Link href="/" aria-label="SuportHub, Intelite Tecnologia: início">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="logo" src="/brand/logo-intelite.webp" alt="" width={108} height={40} />
      </Link>
      <button type="button" className="app-nav-toggle btn sm" aria-expanded={open} aria-controls="app-nav-links" onClick={() => setOpen((v) => !v)}>
        <Icon name={open ? "x" : "menu"} size={18} /> Menu
      </button>
      <div id="app-nav-links" className="app-nav-links" data-open={open || undefined}>
      {!user?.mustChange && <Link href="/" aria-current={on("/") ? "page" : undefined}><Icon name="home" size={16} /> Início</Link>}
      {!user?.mustChange && MODULES.map((m) => {
        const locked = m.access === "login" && !user;
        return (
          <Link key={m.key} href={locked ? `/login?next=${encodeURIComponent(m.href)}` : m.href} aria-current={on(m.href) ? "page" : undefined}>
            {m.title}
            {locked && <Icon name="lock" size={14} title="Exige login" />}
          </Link>
        );
      })}
      {staff && !user?.mustChange && <Link href="/admin" aria-current={on("/admin") ? "page" : undefined}><Icon name="shield" size={16} /> Administração</Link>}
      <span className="grow" />
      {user ? (
        <>
          <span className="muted small user-text"><Icon name="user" size={14} /> {user.name}</span>
          <Link href="/conta" aria-current={on("/conta") ? "page" : undefined}>Minha conta</Link>
          <button type="button" className="btn sm" onClick={logout}><Icon name="logout" size={16} /> Sair</button>
        </>
      ) : (
        <Link className="btn sm primary" href="/login">Entrar</Link>
      )}
      </div>
    </nav>
  );
}
