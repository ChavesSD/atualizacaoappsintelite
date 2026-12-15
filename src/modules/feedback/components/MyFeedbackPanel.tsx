"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useConfirm } from "@/components/Confirm";
import { api } from "@/lib/client-api";
import { Alert, Icon, Skeleton, type IconName } from "@/components/ui";
import { SECTOR_LABEL, SECTORS } from "@/lib/users";
import { TYPE_LABEL, type FeedbackKind } from "../lib/constants";
import { isStaffRole } from "../lib/rules";
import { dateTime, type FeedbackItem, type MemberDto, type Me } from "../lib/client";
import { Avatar } from "./Avatar";

type Mode = "received" | "sent";
const TYPE_ICON: Record<FeedbackKind, IconName> = { POSITIVE: "thumbsUp", NEUTRAL: "minus", NEGATIVE: "thumbsDown" };
const TYPE_TONE: Record<FeedbackKind, string> = { POSITIVE: "ok", NEUTRAL: "", NEGATIVE: "bad" };

function Rating({ value }: { value: number }) {
  return (
    <span className="fb-rating" role="img" aria-label={`Nota ${value} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" size={16} filled={n <= value} className={n <= value ? "on" : ""} />)}
    </span>
  );
}

function Card({ item, mode, onDelete, busy }: { item: FeedbackItem; mode: Mode; onDelete: (i: FeedbackItem) => void; busy: boolean }) {
  const who = mode === "received" ? item.sender : item.receiver;
  const label = mode === "received" ? (item.sender ? item.sender.name : "Anônimo") : who?.name ?? "Conta removida";
  return (
    <li className="fb-item">
      <div className="fb-item-head">
        <Avatar name={who?.name ?? "?"} url={who?.avatarUrl} size={40} />
        <div className="grow">
          <div className="fb-item-who user-text">
            <span className="muted">{mode === "received" ? "De" : "Para"}</span> <strong>{label}</strong>
          </div>
          <div className="muted small">{dateTime(item.createdAt)} · {SECTOR_LABEL[item.receiverSector]}{mode === "sent" && item.anonymous ? " · enviado como anônimo" : ""}</div>
        </div>
        <span className={`badge ${TYPE_TONE[item.type]}`}><Icon name={TYPE_ICON[item.type]} /> {TYPE_LABEL[item.type]}</span>
      </div>
      <Rating value={item.rating} />
      <p className="user-text fb-content">{item.content}</p>
      {item.attachmentUrl && (
        <a href={item.attachmentUrl} target="_blank" rel="noopener noreferrer" className="fb-attach" aria-label="Abrir a imagem anexada em tamanho original (nova aba)">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.attachmentUrl} alt="Imagem anexada ao feedback" loading="lazy" />
        </a>
      )}
      <div className="row">
        <button type="button" className="btn sm danger" disabled={busy} onClick={() => onDelete(item)}>
          <Icon name="trash" size={14} /> Excluir
        </button>
      </div>
    </li>
  );
}

/** Meus feedbacks: recebidos e enviados, com filtro por setor. A equipe também consulta os de qualquer pessoa. */
export function MyFeedbackPanel({ me, members }: { me: Me; members: MemberDto[] }) {
  const [ask, confirmDialog] = useConfirm();
  const staff = isStaffRole(me.role);
  const [mode, setMode] = useState<Mode>("received");
  const [ownerId, setOwnerId] = useState(me.id);
  const [sector, setSector] = useState("TODOS");
  const [items, setItems] = useState<FeedbackItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const q = ownerId === me.id ? "" : `?userId=${encodeURIComponent(ownerId)}`;
      setItems(await api<FeedbackItem[]>(`/api/feedback/${mode}${q}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [mode, ownerId, me.id]);

  useEffect(() => {
    setItems(null);
    void load();
  }, [load]);

  const shown = useMemo(() => (items ?? []).filter((i) => sector === "TODOS" || i.receiverSector === sector), [items, sector]);

  async function remove(i: FeedbackItem) {
    if (!(await ask({ title: "Excluir este feedback?", text: "Esta ação não pode ser desfeita.", confirmLabel: "Excluir" }))) return;
    setBusy(true);
    try {
      await api(`/api/feedback/${encodeURIComponent(i.id)}`, { method: "DELETE" });
      setItems((cur) => cur?.filter((x) => x.id !== i.id) ?? null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const ownerName = ownerId === me.id ? null : members.find((m) => m.id === ownerId)?.name;

  return (
    <div className="stack">
      {confirmDialog}
      <div className="row between">
        <div className="fb-seg" role="group" aria-label="Tipo de lista">
          <button type="button" className="btn" aria-pressed={mode === "received"} onClick={() => setMode("received")}>Recebidos</button>
          <button type="button" className="btn" aria-pressed={mode === "sent"} onClick={() => setMode("sent")}>Enviados</button>
        </div>
        <div className="row">
          {staff && (
            <label className="field fb-inline-field">
              <span>Pessoa</span>
              <select value={ownerId} onChange={(e) => setOwnerId(e.target.value)}>
                <option value={me.id}>Eu ({me.name})</option>
                {members.filter((m) => m.id !== me.id).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </label>
          )}
          <label className="field fb-inline-field">
            <span>Setor</span>
            <select value={sector} onChange={(e) => setSector(e.target.value)}>
              <option value="TODOS">Todos</option>
              {SECTORS.map((s) => <option key={s} value={s}>{SECTOR_LABEL[s]}</option>)}
            </select>
          </label>
        </div>
      </div>

      {ownerName && mode === "sent" && (
        <Alert tone="info" role="note">Os feedbacks enviados como anônimos não aparecem aqui: o anonimato vale também para a equipe.</Alert>
      )}
      {error && <Alert tone="bad" role="alert">{error} <button type="button" className="btn sm" onClick={() => void load()}>Tentar de novo</button></Alert>}

      {!items && !error && (
        <div className="stack" aria-busy="true" aria-label="Carregando feedbacks">
          <Skeleton h={120} r={14} /> <Skeleton h={120} r={14} />
        </div>
      )}

      {items && (
        <>
          <h2 className="fb-h2" aria-live="polite">
            {mode === "received" ? "Feedbacks recebidos" : "Feedbacks enviados"}{ownerName ? ` · ${ownerName}` : ""} <span className="muted">({shown.length})</span>
          </h2>
          {shown.length === 0 ? (
            <div className="card fb-empty">
              <Icon name="message" size={28} />
              <p>{items.length === 0 ? (mode === "received" ? "Nenhum feedback recebido ainda." : "Nenhum feedback enviado ainda.") : "Nenhum feedback neste setor."}</p>
            </div>
          ) : (
            <ul className="plain fb-list">
              {shown.map((i) => <Card key={i.id} item={i} mode={mode} onDelete={remove} busy={busy} />)}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
