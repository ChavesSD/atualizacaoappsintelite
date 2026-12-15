"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client-api";
import { Alert, Skeleton } from "@/components/ui";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function ConteudoPage() {
  const [steps, setSteps] = useState<any[] | null>(null);
  const [hosts, setHosts] = useState("");
  const [links, setLinks] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => { api<{ role: string }>("/api/auth/me").then((m) => setIsAdmin(m.role === "ADMIN")).catch(() => {}); }, []);
  const load = useCallback(() => {
    api<any[]>("/api/admin/atualizacao/steps").then(setSteps).catch((e) => setMsg({ ok: false, text: e.message }));
    api<{ videoHosts: string; links: string[] }>("/api/admin/atualizacao/settings").then((s) => { setHosts(s.videoHosts); setLinks(s.links.join("\n")); }).catch((e) => setMsg({ ok: false, text: `Não foi possível carregar as configurações: ${e.message}` }));
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="stack">
      <h1>Conteúdo do tutorial</h1>
      <p className="muted">Edite o texto de cada etapa: um passo por linha; <code>## Título</code> cria um bloco (na etapa “Atualizar”, cada bloco acompanha um capítulo do vídeo, na mesma ordem); <code>**texto**</code> deixa em negrito nomes de botões e menus; <code>[[downloads]]</code> mostra as opções de download e <code>[[video:ajustar]]</code> o vídeo de ajuste da tela. Também dá para definir o aviso e uma imagem de referência. As mudanças valem na hora para quem abrir a página pública.</p>
      {msg && <div style={{ position: "sticky", top: "var(--s-2)", zIndex: 5 }}><Alert tone={msg.ok ? "ok" : "bad"} role={msg.ok ? "status" : "alert"}>{msg.text}</Alert></div>}
      {!isAdmin && <Alert tone="info" role="note">Links de download e domínios de vídeo chegam a todos os clientes: só o administrador altera. Você pode editar as etapas abaixo.</Alert>}

      <section className="card stack"><h2>Links de download do aplicativo</h2>
        <p className="muted small">O aplicativo é o mesmo para totem e painel. Um link por linha (https): aparecem como “Opção 1, 2…” para o cliente, seguidos do download direto desta página.</p>
        <label className="field"><span>Links (um por linha)</span><textarea value={links} disabled={!isAdmin} onChange={(e) => setLinks(e.target.value)} placeholder="is.gd/aihib19" /></label>
        <button className="btn" disabled={!isAdmin} style={{ alignSelf: "flex-start" }} onClick={async () => { try { const r = await api<{ links: string[] }>("/api/admin/atualizacao/settings", { method: "PUT", body: { links: links.split("\n") } }); setLinks(r.links.join("\n")); setMsg({ ok: true, text: "Links de download salvos." }); } catch (e) { setMsg({ ok: false, text: (e as Error).message }); } }}>Salvar links</button>
      </section>

      <section className="card stack"><h2>Domínios de vídeo autorizados</h2>
        <p className="muted small">Só links https desses domínios podem ser usados nos vídeos. Um por linha.</p>
        <label className="field"><span>Domínios autorizados (um por linha)</span><textarea value={hosts} disabled={!isAdmin} onChange={(e) => setHosts(e.target.value)} placeholder="videos.intelite.com.br" /></label>
        <button className="btn" disabled={!isAdmin} style={{ alignSelf: "flex-start" }} onClick={async () => { try { const r = await api<{ videoHosts: string }>("/api/admin/atualizacao/settings", { method: "PUT", body: { videoHosts: hosts } }); setHosts(r.videoHosts); setMsg({ ok: true, text: "Domínios salvos." }); } catch (e) { setMsg({ ok: false, text: (e as Error).message }); } }}>Salvar domínios</button>
      </section>

      {steps === null && !msg && <div className="stack" aria-busy="true"><Skeleton h={56} /><Skeleton h={56} /><Skeleton h={56} /></div>}
      {steps?.map((s) => <StepForm key={s.id} step={s} onMsg={setMsg} />)}
    </div>
  );
}

function StepForm({ step, onMsg }: { step: any; onMsg: (m: { ok: boolean; text: string }) => void }) {
  const [f, setF] = useState({ title: step.title, instructions: step.instructions, warning: step.warning ?? "", imagePath: step.imagePath ?? "", videoUrl: step.videoUrl ?? "", videoTitle: step.videoTitle ?? "", active: step.active });
  const set = (k: keyof typeof f, v: string | boolean) => setF({ ...f, [k]: v });
  const [saving, setSaving] = useState(false);
  async function save() {
    setSaving(true);
    try {
      await api(`/api/admin/atualizacao/steps/${step.id}`, { method: "PUT", body: { ...f, warning: f.warning || null, imagePath: f.imagePath || null, videoUrl: f.videoUrl || null, videoTitle: f.videoTitle || null } });
      onMsg({ ok: true, text: `“${f.title}” salvo.` });
    } catch (e) { onMsg({ ok: false, text: (e as Error).message }); }
    finally { setSaving(false); }
  }
  async function upload(file: File) {
    try { const form = new FormData(); form.set("file", file); set("imagePath", (await api<{ path: string }>("/api/admin/atualizacao/upload", { form })).path); }
    catch (e) { onMsg({ ok: false, text: (e as Error).message }); }
  }
  return (
    <details className="card">
      <summary><strong>{step.title}</strong> <span className="muted small">({step.key}){!f.active ? " · oculta" : ""}</span></summary>
      <div className="stack" style={{ marginTop: 12 }}>
        <label className="field"><span>Título</span><input type="text" value={f.title} onChange={(e) => set("title", e.target.value)} /></label>
        <label className="field"><span>Passos (um por linha)</span><textarea rows={6} value={f.instructions} onChange={(e) => set("instructions", e.target.value)} /></label>
        <label className="field"><span>Aviso de atenção (opcional)</span><input type="text" value={f.warning} onChange={(e) => set("warning", e.target.value)} /></label>
        <div className="grid2">
          <label className="field"><span>Link do vídeo (opcional)</span><input type="url" placeholder="https://www.youtube.com/watch?v=…" value={f.videoUrl} onChange={(e) => set("videoUrl", e.target.value)} /></label>
          <label className="field"><span>Título do vídeo</span><input type="text" value={f.videoTitle} onChange={(e) => set("videoTitle", e.target.value)} /></label>
        </div>
        <div className="row">
          {f.imagePath && <><img src={`/api/assets/${f.imagePath}`} alt="" style={{ height: 70, borderRadius: 6 }} /><button className="btn sm" onClick={() => set("imagePath", "")}>Remover imagem</button></>}
          <label className="btn sm" style={{ cursor: "pointer" }}>{f.imagePath ? "Trocar imagem" : "Adicionar imagem de referência"}<input type="file" accept="image/jpeg,image/png,image/webp" className="visually-hidden" onChange={(e) => { const x = e.target.files?.[0]; if (x) upload(x); e.target.value = ""; }} /></label>
        </div>
        <label className="check"><input type="checkbox" checked={f.active} onChange={(e) => set("active", e.target.checked)} /><span>Etapa visível na página pública</span></label>
        <button className="btn primary" disabled={saving} style={{ alignSelf: "flex-start" }} onClick={save}>{saving ? "Salvando…" : "Salvar"}</button>
      </div>
    </details>
  );
}
