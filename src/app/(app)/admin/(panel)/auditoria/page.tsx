import type { Metadata } from "next";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { getUser, isStaff } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Auditoria" };

/** Registro das ações administrativas (criação/remoção de usuários, trocas de senha, exclusão de envios…). */
export default async function AuditoriaPage() {
  const me = await getUser();
  if (!me || !isStaff(me)) redirect("/");
  if (me.mustChangePassword) return null;
  const rows = await db.auditLog.findMany({ orderBy: { at: "desc" }, take: 200 });
  return (
    <div className="stack">
      <h1>Auditoria</h1>
      <p className="muted">As 200 ações mais recentes, da mais nova para a mais antiga.</p>
      <div className="card tablewrap">
        {rows.length === 0 ? (
          <p className="muted">Nenhuma ação registrada ainda.</p>
        ) : (
          <table className="cards">
            <caption className="visually-hidden">Registro de ações administrativas</caption>
            <thead><tr><th scope="col">Quando</th><th scope="col">Quem</th><th scope="col">Ação</th><th scope="col">Alvo</th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td className="cell-main"><strong>{a.at.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</strong></td>
                  <td className="user-text" data-label="Quem">{a.actorName}</td>
                  <td data-label="Ação"><code>{a.action}</code></td>
                  <td className="user-text" data-label="Alvo">{a.target ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
