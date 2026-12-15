import Link from "next/link";
import { getUser, isStaff } from "@/lib/auth";
import { MODULES } from "@/lib/modules";
import { Icon } from "@/components/ui";

export default async function HubHome() {
  const user = await getUser();
  const first = user?.name.split(" ")[0];
  return (
    <div className="stack hub">
      <header className="hub-head">
        <h1>{first ? `Olá, ${first}` : "SuportHub"}</h1>
        <p className="lead">Tudo o que o suporte da Intelite usa, num só lugar.</p>
      </header>

      <ul className="module-grid" aria-label="Módulos">
        {MODULES.map((m) => {
          const locked = m.access === "login" && !user;
          return (
            <li key={m.key}>
              <Link className="module-card" href={locked ? `/login?next=${encodeURIComponent(m.href)}` : m.href}>
                <span className="module-icon" aria-hidden><Icon name={m.icon} size={24} /></span>
                <span className="module-title">{m.title}</span>
                <span className="module-text">{m.summary}</span>
                <span className="module-go">
                  {locked ? <><Icon name="lock" size={16} /> Entrar para acessar</> : <>{m.action} <Icon name="arrowRight" size={16} /></>}
                </span>
              </Link>
            </li>
          );
        })}
        {user && isStaff(user) && (
          <li>
            <Link className="module-card" href="/admin">
              <span className="module-icon" aria-hidden><Icon name="shield" size={24} /></span>
              <span className="module-title">Administração</span>
              <span className="module-text">Envios dos clientes, conteúdo do tutorial, usuários da equipe e registro de ações.</span>
              <span className="module-go">Abrir a administração <Icon name="arrowRight" size={16} /></span>
            </Link>
          </li>
        )}
      </ul>
    </div>
  );
}
