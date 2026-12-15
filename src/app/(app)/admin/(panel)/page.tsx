import Link from "next/link";
import { db } from "@/lib/db";
import { Icon, type IconName } from "@/components/ui";

export const dynamic = "force-dynamic";

function Tile({ href, icon, n, label, hint, alert }: { href: string; icon: IconName; n: number; label: string; hint: string; alert?: boolean }) {
  return (
    <li>
      <Link className="module-card" href={href}>
        <span className="module-icon" aria-hidden><Icon name={icon} size={22} /></span>
        <span className="module-title">{n} <span className="module-unit">{label}</span></span>
        <span className="module-text">{hint}</span>
        {alert && n > 0 && <span className="flag warn"><Icon name="alert" />Ação da equipe</span>}
      </Link>
    </li>
  );
}

/** Visão geral: o que pede ação da equipe agora, em todos os módulos. */
export default async function AdminHome() {
  const [aguardando, ajuda, usuarios, feedbacks, ultimos] = await Promise.all([
    db.submission.count({ where: { status: "ENVIADO" } }),
    db.submission.count({ where: { helpRequested: true, helpResolved: false } }),
    db.user.count({ where: { active: true } }),
    db.feedback.count(),
    db.auditLog.findMany({ orderBy: { at: "desc" }, take: 5 }),
  ]);
  return (
    <div className="stack">
      <h1>Painel</h1>
      <ul className="module-grid" aria-label="Pendências">
        <Tile href="/admin/atualizacao?status=ENVIADO" icon="clock" n={aguardando} label="aguardando conferência" hint="Envios de atualização com foto para a equipe validar." alert />
        <Tile href="/admin/atualizacao" icon="alert" n={ajuda} label="pedidos de ajuda" hint="Clientes que pediram ajuda no tutorial e ainda não foram atendidos." alert />
        <Tile href="/admin/usuarios" icon="users" n={usuarios} label="usuários ativos" hint="Contas da equipe com acesso ao SuportHub." />
        <Tile href="/feedback" icon="message" n={feedbacks} label="feedbacks registrados" hint="Total de avaliações entre colegas." />
      </ul>
      <section className="card" aria-labelledby="h-audit">
        <div className="row between"><h2 id="h-audit">Últimas ações</h2><Link className="btn sm" href="/admin/auditoria">Ver tudo</Link></div>
        {ultimos.length === 0 ? (
          <p className="muted">Nenhuma ação registrada ainda.</p>
        ) : (
          <ul className="plain">
            {ultimos.map((a) => (
              <li key={a.id}><strong className="user-text">{a.actorName}</strong> · <code>{a.action}</code> <span className="muted small">{a.at.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</span></li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
