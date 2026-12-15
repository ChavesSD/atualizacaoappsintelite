"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client-api";
import { ROLE_LABEL, ROLES, SECTOR_LABEL, SECTORS, type PublicUser } from "@/lib/users";
import { Alert, Icon, Skeleton } from "@/components/ui";
import { useConfirm } from "@/components/Confirm";

type Row = Pick<PublicUser, "id" | "username" | "name" | "role" | "sector" | "active">;
type Msg = { ok: boolean; text: string } | null;
const EMPTY = { name: "", username: "", password: "", role: "EMPLOYEE", sector: "GERAL" };

export default function UsuariosPage() {
  const [users, setUsers] = useState<Row[] | null>(null);
  const [f, setF] = useState(EMPTY);
  const [msg, setMsg] = useState<Msg>(null);
  const [me, setMe] = useState<{ role: string } | null>(null);
  const load = useCallback(() => api<Row[]>("/api/admin/users").then(setUsers).catch((e) => setMsg({ ok: false, text: e.message })), []);
  useEffect(() => { load(); api<{ role: string }>("/api/auth/me").then(setMe).catch(() => {}); }, [load]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const isAdmin = me?.role === "ADMIN";
  const [busy, setBusy] = useState(false);
  const [ask, confirmDialog] = useConfirm();
  const [reset, setReset] = useState<{ user: Row; password: string } | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (reset) dlg.current?.showModal(); else dlg.current?.close(); }, [reset]);

  async function run(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    try { await fn(); setMsg({ ok: true, text: ok }); load(); }
    catch (err) { setMsg({ ok: false, text: (err as Error).message }); }
    finally { setBusy(false); }
  }
  const add = (e: React.FormEvent) => { e.preventDefault(); run(async () => { await api("/api/admin/users", { body: f }); setF(EMPTY); }, `Usuário ${f.username} criado. Peça para trocar a senha em “Minha conta”.`); };
  const patch = (id: string, body: object, ok: string) => run(() => api("/api/admin/users", { method: "PATCH", body: { id, ...body } }), ok);
  const confirmReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reset) return;
    const { user, password } = reset;
    setReset(null);
    patch(user.id, { password }, "Senha redefinida. As sessões abertas dessa pessoa foram encerradas.");
  };
  const remove = async (u: Row) => {
    if (await ask({ title: `Remover ${u.name}?`, text: "Os feedbacks recebidos por essa pessoa também serão apagados. Esta ação não pode ser desfeita.", confirmLabel: "Remover" })) {
      run(() => api(`/api/admin/users?id=${encodeURIComponent(u.id)}`, { method: "DELETE" }), "Usuário removido.");
    }
  };

  return (
    <div className="stack">
      <h1>Usuários</h1>
      {msg && <Alert tone={msg.ok ? "ok" : "bad"} role={msg.ok ? "status" : "alert"}>{msg.text}</Alert>}
      <div className="card tablewrap" aria-busy={users === null}>
        {users === null && !msg && <Skeleton h={120} />}
        <table className="cards">
          <caption className="visually-hidden">Usuários da equipe</caption>
          <thead><tr><th scope="col">Nome</th><th scope="col">Login</th><th scope="col">Papel</th><th scope="col">Setor</th><th scope="col">Situação</th><th scope="col"><span className="visually-hidden">Ações</span></th></tr></thead>
          <tbody>
            {users?.map((u) => (
              <tr key={u.id}>
                <td className="user-text cell-main"><strong>{u.name}</strong></td>
                <td className="user-text" data-label="Login">{u.username}</td>
                <td data-label="Papel">
                  {isAdmin ? (
                    <select aria-label={`Papel de ${u.name}`} value={u.role} onChange={(e) => patch(u.id, { role: e.target.value }, "Papel atualizado.")}>
                      {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                    </select>
                  ) : ROLE_LABEL[u.role]}
                </td>
                <td data-label="Setor">
                  <select aria-label={`Setor de ${u.name}`} value={u.sector} onChange={(e) => patch(u.id, { sector: e.target.value }, "Setor atualizado.")}>
                    {SECTORS.map((s) => <option key={s} value={s}>{SECTOR_LABEL[s]}</option>)}
                  </select>
                </td>
                <td data-label="Situação"><span className={`badge ${u.active ? "ok" : ""}`}>{u.active ? "ativo" : "desativado"}</span></td>
                <td className="cell-main">
                  <div className="row">
                    <button className="btn sm" disabled={busy} onClick={() => patch(u.id, { active: !u.active }, u.active ? "Usuário desativado." : "Usuário reativado.")}>{u.active ? "Desativar" : "Reativar"}</button>
                    <button className="btn sm" disabled={busy} onClick={() => setReset({ user: u, password: "" })}>Redefinir senha</button>
                    <button className="btn sm danger" disabled={busy} onClick={() => remove(u)}><Icon name="trash" size={14} /> Remover</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form className="card stack" onSubmit={add} style={{ maxWidth: 520 }}>
        <h2>Novo usuário</h2>
        <label className="field"><span>Nome</span><input type="text" value={f.name} onChange={set("name")} required /></label>
        <label className="field"><span>Login (e-mail ou apelido)</span><input type="text" value={f.username} onChange={set("username")} autoCapitalize="none" autoComplete="off" required /></label>
        <label className="field"><span>Senha provisória (mín. 8; 10 para administrador e supervisor)</span><input type="password" value={f.password} onChange={set("password")} minLength={8} autoComplete="new-password" required /></label>
        <div className="row">
          {isAdmin && (
            <label className="field grow"><span>Papel</span><select value={f.role} onChange={set("role")}>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></label>
          )}
          <label className="field grow"><span>Setor</span><select value={f.sector} onChange={set("sector")}>{SECTORS.map((s) => <option key={s} value={s}>{SECTOR_LABEL[s]}</option>)}</select></label>
        </div>
        <button className="btn primary" disabled={busy}>Criar usuário</button>
      </form>
      {confirmDialog}
      <dialog ref={dlg} aria-labelledby="reset-titulo" onClose={() => setReset(null)} style={{ padding: "var(--s-5)", maxWidth: 420 }}>
        {reset && (
          <form className="stack" onSubmit={confirmReset}>
            <h2 id="reset-titulo">Redefinir senha</h2>
            <p className="muted small" style={{ margin: 0 }}>Nova senha para <strong className="user-text">{reset.user.name}</strong>. As sessões abertas dessa pessoa serão encerradas.</p>
            <label className="field"><span>Senha provisória (mín. 8; 10 para administrador e supervisor)</span>
              <input type="password" value={reset.password} onChange={(e) => setReset({ ...reset, password: e.target.value })} minLength={8} autoComplete="new-password" required />
            </label>
            <div className="row">
              <button type="button" className="btn" onClick={() => setReset(null)}>Cancelar</button>
              <button className="btn primary">Redefinir</button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
