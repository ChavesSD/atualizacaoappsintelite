"use client";
import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type FormEvent } from "react";
import { api } from "@/lib/client-api";
import { Alert, Icon, type IconName } from "@/components/ui";
import { SECTOR_LABEL, SECTORS } from "@/lib/users";
import { MAX_ATTACHMENT_BYTES, MAX_CONTENT, TYPE_LABEL, type FeedbackKind } from "../lib/constants";
import { resizeImage, type MemberDto, type Me } from "../lib/client";

const TYPE_ICON: Record<FeedbackKind, IconName> = { POSITIVE: "thumbsUp", NEUTRAL: "minus", NEGATIVE: "thumbsDown" };
const TYPE_ORDER: FeedbackKind[] = ["POSITIVE", "NEUTRAL", "NEGATIVE"];
const ACCEPT = "image/jpeg,image/png,image/webp";

type Errors = Partial<Record<"receiverId" | "rating" | "content" | "attachment", string>>;

/** Enviar feedback: destinatário, nota, tipo, texto, anonimato e anexo de imagem (opcional, também por colar). */
export function SendPanel({ me, members }: { me: Me; members: MemberDto[] }) {
  const [receiverId, setReceiverId] = useState("");
  const [rating, setRating] = useState(0);
  const [type, setType] = useState<FeedbackKind>("NEUTRAL");
  const [content, setContent] = useState("");
  const [anonymous, setAnonymous] = useState(true);
  const [file, setFile] = useState<File | Blob | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [fail, setFail] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const bySector = useMemo(
    () => SECTORS.map((s) => ({ sector: s, people: members.filter((m) => m.id !== me.id && m.sector === s) })).filter((g) => g.people.length),
    [members, me.id],
  );
  const receiver = members.find((m) => m.id === receiverId);
  const clearErr = (k: keyof Errors) => setErrors((e) => (e[k] ? { ...e, [k]: undefined } : e));

  async function pick(f: File | null | undefined) {
    if (!f) return;
    setErrors((e) => ({ ...e, attachment: undefined }));
    if (!ACCEPT.split(",").includes(f.type)) return setErrors((e) => ({ ...e, attachment: "Use uma imagem JPEG, PNG ou WebP." }));
    try {
      // acima do limite, reduz no navegador em vez de recusar
      setFile(f.size > MAX_ATTACHMENT_BYTES ? await resizeImage(f, 2000) : f);
    } catch (err) {
      setErrors((e) => ({ ...e, attachment: (err as Error).message }));
    }
  }

  function onPaste(e: ClipboardEvent<HTMLTextAreaElement>) {
    const img = Array.from(e.clipboardData.files).find((f) => f.type.startsWith("image/"));
    if (img) {
      e.preventDefault();
      void pick(img);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setDone(null);
    setFail(null);
    const next: Errors = {};
    if (!receiverId) next.receiverId = "Escolha quem vai receber o feedback.";
    if (!rating) next.rating = "Escolha uma nota de 1 a 5.";
    if (!content.trim()) next.content = "Escreva o feedback.";
    setErrors(next);
    if (Object.keys(next).length) {
      document.getElementById(next.receiverId ? "fb-receiver" : next.rating ? "fb-rating-legend" : "fb-content")?.focus();
      return;
    }
    const form = new FormData();
    form.set("receiverId", receiverId);
    form.set("rating", String(rating));
    form.set("type", type);
    form.set("content", content.trim());
    form.set("anonymous", String(anonymous));
    if (file) form.set("attachment", file, file instanceof File ? file.name : "anexo.webp");
    setBusy(true);
    try {
      await api("/api/feedback", { form });
      setDone(`Feedback enviado para ${receiver?.name ?? "a pessoa escolhida"}${anonymous ? " de forma anônima" : ""}.`);
      setReceiverId(""); setRating(0); setType("NEUTRAL"); setContent(""); setFile(null);
      if (fileInput.current) fileInput.current.value = "";
    } catch (err) {
      setFail((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card stack fb-form" onSubmit={submit} noValidate>
      <h2 className="fb-h2">Enviar feedback</h2>

      {done && <Alert tone="ok" role="status">{done}</Alert>}
      {fail && <Alert tone="bad" role="alert">{fail}</Alert>}

      <label className="field">
        <span>Para quem?</span>
        <select id="fb-receiver" value={receiverId} onChange={(e) => { setReceiverId(e.target.value); clearErr("receiverId"); }} aria-invalid={!!errors.receiverId} aria-describedby={errors.receiverId ? "fb-receiver-err" : undefined}>
          <option value="">Selecione uma pessoa</option>
          {bySector.map((g) => (
            <optgroup key={g.sector} label={SECTOR_LABEL[g.sector]}>
              {g.people.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </optgroup>
          ))}
        </select>
        {errors.receiverId && <p className="field-error" id="fb-receiver-err">{errors.receiverId}</p>}
      </label>

      <fieldset className="stack" aria-describedby={errors.rating ? "fb-rating-err" : undefined}>
        <legend id="fb-rating-legend" tabIndex={-1}>Nota</legend>
        <div className="stars">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={`opt ${rating >= n ? "on" : ""}`}>
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => { setRating(n); clearErr("rating"); }} />
              <Icon name="star" />
              <span className="visually-hidden">{n} de 5</span>
            </label>
          ))}
        </div>
        <p className="hint" aria-live="polite">{rating ? `Nota ${rating} de 5` : "Toque nas estrelas para avaliar."}</p>
        {errors.rating && <p className="field-error" id="fb-rating-err">{errors.rating}</p>}
      </fieldset>

      <fieldset>
        <legend>Tipo</legend>
        <div className="fb-types">
          {TYPE_ORDER.map((t) => (
            <label key={t} className="opt">
              <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} />
              <Icon name={TYPE_ICON[t]} size={18} />
              <span>{TYPE_LABEL[t]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="field">
        <span>Seu feedback</span>
        <textarea
          id="fb-content"
          value={content}
          maxLength={MAX_CONTENT}
          rows={6}
          onChange={(e) => { setContent(e.target.value); clearErr("content"); }}
          onPaste={onPaste}
          aria-invalid={!!errors.content}
          aria-describedby={`fb-content-hint${errors.content ? " fb-content-err" : ""}`}
        />
        <span className="hint" id="fb-content-hint">{content.length}/{MAX_CONTENT} caracteres. Dica: cole uma imagem aqui para anexá-la.</span>
        {errors.content && <p className="field-error" id="fb-content-err">{errors.content}</p>}
      </label>

      <div className="stack">
        <div className="row">
          <label className="btn">
            <Icon name="image" size={18} /> {file ? "Trocar imagem" : "Anexar imagem"}
            <input ref={fileInput} type="file" accept={ACCEPT} className="visually-hidden" onChange={(e) => void pick(e.target.files?.[0])} />
          </label>
          <span className="hint">JPEG, PNG ou WebP, até 5 MB (opcional).</span>
        </div>
        {errors.attachment && <p className="field-error">{errors.attachment}</p>}
        {preview && (
          <div className="fb-preview">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Pré-visualização da imagem anexada" />
            <button type="button" className="btn sm" onClick={() => { setFile(null); if (fileInput.current) fileInput.current.value = ""; }}>
              <Icon name="trash" size={14} /> Remover imagem
            </button>
          </div>
        )}
      </div>

      <label className="check">
        <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
        <span>
          <strong>Enviar de forma anônima</strong>
          <span className="hint" style={{ display: "block" }}>Quem recebe e a equipe não veem que foi você.</span>
        </span>
      </label>

      <button className="btn primary lg" disabled={busy}>
        {busy ? <><span className="spinner" aria-hidden /> Enviando…</> : <><Icon name="send" size={18} /> Enviar feedback</>}
      </button>
    </form>
  );
}
