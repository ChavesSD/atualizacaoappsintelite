"use client";
import Link from "next/link";
import { useConfirm } from "@/components/Confirm";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { api } from "@/lib/client-api";
import { Alert, Icon } from "@/components/ui";
import { ROLE_LABEL, SECTOR_LABEL, SECTORS } from "@/lib/users";
import { SKILL_KEYS, SKILL_LABEL, type SkillKey } from "../lib/constants";
import { canEditPerformance, isStaffRole } from "../lib/rules";
import { resizeImage, type MemberDto, type Me } from "../lib/client";
import { Avatar } from "./Avatar";

type Msg = { ok: boolean; text: string } | null;

function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div className="fb-skill">
      <span className="fb-skill-l">{label}</span>
      <span className="fb-meter" aria-hidden><i style={{ width: `${(value / max) * 100}%` }} /></span>
      <span className="fb-skill-v">{max === 100 ? `${value}%` : `${value}/${max}`}<span className="visually-hidden"> em {label}</span></span>
    </div>
  );
}

/** Editor de skills e taxa de resolução (equipe). `dialog` nativo: foco preso, Esc fecha. */
function EditDialog({ member, onClose, onSaved }: { member: MemberDto; onClose: () => void; onSaved: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [skills, setSkills] = useState<Record<SkillKey, string>>(() => Object.fromEntries(SKILL_KEYS.map((k) => [k, String(member.skills[k])])) as Record<SkillKey, string>);
  const [rate, setRate] = useState(String(member.resolutionRate));
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  async function save(e: FormEvent) {
    e.preventDefault();
    const nums = SKILL_KEYS.map((k) => Number(skills[k]));
    const r = Number(rate);
    if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 5)) return setErr("As notas vão de 0 a 5, em números inteiros.");
    if (!Number.isInteger(r) || r < 0 || r > 100) return setErr("A taxa de resolução vai de 0 a 100.");
    setBusy(true);
    setErr(null);
    try {
      await api(`/api/feedback/members/${encodeURIComponent(member.id)}`, {
        method: "PATCH",
        body: { skills: Object.fromEntries(SKILL_KEYS.map((k, i) => [k, nums[i]])), resolutionRate: r },
      });
      onSaved();
    } catch (e2) {
      setErr((e2 as Error).message);
      setBusy(false);
    }
  }

  return (
    <dialog ref={ref} className="fb-dialog" aria-labelledby="fb-edit-title" onClose={onClose}>
      <form className="stack" onSubmit={save} noValidate>
        <h2 id="fb-edit-title">Desempenho de {member.name}</h2>
        {err && <Alert tone="bad" role="alert">{err}</Alert>}
        <div className="fb-edit-grid">
          {SKILL_KEYS.map((k) => (
            <label key={k} className="field">
              <span>{SKILL_LABEL[k]} (0 a 5)</span>
              <input type="number" inputMode="numeric" min={0} max={5} step={1} value={skills[k]} onChange={(e) => setSkills({ ...skills, [k]: e.target.value })} />
            </label>
          ))}
          <label className="field">
            <span>Taxa de resolução (0 a 100%)</span>
            <input type="number" inputMode="numeric" min={0} max={100} step={1} value={rate} onChange={(e) => setRate(e.target.value)} />
          </label>
        </div>
        <div className="row">
          <button className="btn primary" disabled={busy}>{busy ? "Salvando…" : "Salvar"}</button>
          <button type="button" className="btn" onClick={() => ref.current?.close()}>Cancelar</button>
        </div>
      </form>
    </dialog>
  );
}

/** Equipe: perfil, skills, taxa de resolução e foto. Quem é da equipe edita skills/taxa dos colaboradores. */
export function TeamPanel({ me, members, reload }: { me: Me; members: MemberDto[]; reload: () => Promise<void> }) {
  const [ask, confirmDialog] = useConfirm();
  const staff = isStaffRole(me.role);
  const [sector, setSector] = useState("TODOS");
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<MemberDto | null>(null);

  const shown = useMemo(() => {
    const term = q.trim().toLocaleLowerCase("pt-BR");
    return members.filter((m) => (sector === "TODOS" || m.sector === sector) && (!term || m.name.toLocaleLowerCase("pt-BR").includes(term)));
  }, [members, sector, q]);

  const query = (m: MemberDto) => (m.id === me.id ? "" : `?userId=${encodeURIComponent(m.id)}`);

  async function upload(m: MemberDto, f: File | undefined) {
    if (!f) return;
    setBusyId(m.id);
    setMsg(null);
    try {
      const small = await resizeImage(f, 512);
      const form = new FormData();
      form.set("file", small, small.type === "image/webp" ? "foto.webp" : "foto.jpg");
      await api(`/api/feedback/avatar${query(m)}`, { form });
      await reload();
      setMsg({ ok: true, text: `Foto de ${m.name} atualizada.` });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusyId(null);
    }
  }

  async function removePhoto(m: MemberDto) {
    if (!(await ask({ title: `Remover a foto de ${m.name}?`, confirmLabel: "Remover" }))) return;
    setBusyId(m.id);
    setMsg(null);
    try {
      await api(`/api/feedback/avatar${query(m)}`, { method: "DELETE" });
      await reload();
      setMsg({ ok: true, text: `Foto de ${m.name} removida.` });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="stack">
      {confirmDialog}
      <div className="row between">
        <h2 className="fb-h2">Equipe <span className="muted">({shown.length})</span></h2>
        <div className="row">
          <label className="field fb-inline-field">
            <span>Buscar por nome</span>
            <input type="text" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
          </label>
          <label className="field fb-inline-field">
            <span>Setor</span>
            <select value={sector} onChange={(e) => setSector(e.target.value)}>
              <option value="TODOS">Todos</option>
              {SECTORS.map((s) => <option key={s} value={s}>{SECTOR_LABEL[s]}</option>)}
            </select>
          </label>
        </div>
      </div>

      {staff && (
        <Alert tone="info" role="note">
          Para criar contas, trocar senha, papel ou setor, ou desativar alguém, use <Link href="/admin/usuarios">Administração &gt; Usuários</Link>. Aqui você ajusta o desempenho e a foto.
        </Alert>
      )}
      {msg && <Alert tone={msg.ok ? "ok" : "bad"} role={msg.ok ? "status" : "alert"}>{msg.text}</Alert>}

      {shown.length === 0 ? (
        <div className="card fb-empty"><Icon name="users" size={28} /><p>Ninguém encontrado com esse filtro.</p></div>
      ) : (
        <ul className="plain fb-team">
          {shown.map((m) => {
            const canPhoto = m.id === me.id || staff;
            const canEdit = staff && canEditPerformance(me, m);
            return (
              <li key={m.id} className="fb-member">
                <div className="fb-member-head">
                  <Avatar name={m.name} url={m.avatarUrl} size={56} />
                  <div className="grow">
                    <h3 className="user-text">{m.name}{m.id === me.id && <span className="muted"> (você)</span>}</h3>
                    <div className="row">
                      <span className="badge info">{SECTOR_LABEL[m.sector]}</span>
                      <span className="badge">{ROLE_LABEL[m.role]}</span>
                    </div>
                  </div>
                </div>

                <div className="fb-skills">
                  {SKILL_KEYS.map((k) => <Meter key={k} value={m.skills[k]} max={5} label={SKILL_LABEL[k]} />)}
                  <Meter value={m.resolutionRate} max={100} label="Taxa de resolução" />
                </div>

                {(canPhoto || canEdit) && (
                  <div className="row">
                    {canPhoto && (
                      <label className="btn sm" aria-disabled={busyId === m.id}>
                        <Icon name="camera" size={14} /> {m.avatarUrl ? "Trocar foto" : "Enviar foto"}
                        <span className="visually-hidden"> de {m.name}</span>
                        <input type="file" accept="image/jpeg,image/png,image/webp" className="visually-hidden" disabled={busyId === m.id} onChange={(e) => { void upload(m, e.target.files?.[0]); e.target.value = ""; }} />
                      </label>
                    )}
                    {canPhoto && m.avatarUrl && (
                      <button type="button" className="btn sm" disabled={busyId === m.id} onClick={() => void removePhoto(m)}>
                        <Icon name="trash" size={14} /> Remover foto<span className="visually-hidden"> de {m.name}</span>
                      </button>
                    )}
                    {canEdit && (
                      <button type="button" className="btn sm" onClick={() => setEditing(m)}>
                        <Icon name="edit" size={14} /> Editar desempenho<span className="visually-hidden"> de {m.name}</span>
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <EditDialog
          member={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            const name = editing.name;
            setEditing(null);
            await reload();
            setMsg({ ok: true, text: `Desempenho de ${name} atualizado.` });
          }}
        />
      )}
    </div>
  );
}
