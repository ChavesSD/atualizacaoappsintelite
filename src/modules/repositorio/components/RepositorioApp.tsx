"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Icon, Skeleton } from "@/components/ui";
import { api } from "@/lib/client-api";
import { countList, filterNodes } from "../lib/search";
import { emptyBlocks } from "../lib/static-blocks";
import type { RepoBlock, TreeResponse } from "../lib/types";
import { Tree, type CopyHandlers } from "./Tree";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function ManualCopy({ title, text, onClose }: { title: string; text: string; onClose: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, [text]);
  return (
    <div className="card repo-manual" role="group" aria-labelledby="repo-manual-t">
      <div className="row between">
        <h2 id="repo-manual-t" className="repo-manual-h">Copiar manualmente: {title}</h2>
        <button type="button" className="btn sm ghost" onClick={onClose}>
          <Icon name="x" size={16} /> Fechar
        </button>
      </div>
      <p className="muted small">O navegador não permitiu a cópia automática. O texto abaixo já está selecionado: use Ctrl+C (ou “Copiar” no menu do celular).</p>
      <label className="field">
        <span>Texto para copiar</span>
        <textarea ref={ref} readOnly value={text} rows={6} onFocus={(e) => e.currentTarget.select()} />
      </label>
    </div>
  );
}

function BlockView({
  block, loading, failed, query, open, onToggle, h,
}: {
  block: RepoBlock;
  loading: boolean;
  failed: boolean;
  query: string;
  open: boolean;
  onToggle: () => void;
  h: CopyHandlers;
}) {
  const searching = query.trim() !== "";
  const nodes = useMemo(() => filterNodes(block.children, query), [block.children, query]);
  const count = countList(nodes);
  const pending = block.source === "drive" && loading;
  const bodyId = `repo-body-${block.id}`;
  const expanded = open || searching;
  return (
    <section className="repo-block" style={{ "--accent": block.accent } as React.CSSProperties}>
      <h2 className="repo-block-h">
        <button type="button" className="repo-block-toggle" aria-expanded={expanded} aria-controls={bodyId} onClick={onToggle}>
          <Icon name={block.icon} size={22} className="repo-ico" />
          <span className="repo-block-title grow">{block.title}</span>
          {pending ? (
            <span className="repo-count" aria-label="carregando"><Skeleton h={14} w={22} r={6} /></span>
          ) : (
            <span className="repo-count">
              {count}
              <span className="visually-hidden"> {count === 1 ? "item" : "itens"}</span>
            </span>
          )}
          <Icon name="chevron" size={20} className={expanded ? "repo-chev open" : "repo-chev"} />
        </button>
      </h2>
      <div id={bodyId} className="repo-block-body" hidden={!expanded}>
        {expanded &&
          (pending ? (
            <div className="stack" aria-busy="true">
              <Skeleton h={44} /> <Skeleton h={44} /> <Skeleton h={44} />
            </div>
          ) : nodes.length ? (
            <Tree nodes={nodes} forceOpen={searching} h={h} />
          ) : (
            <p className="repo-empty">
              {searching
                ? "Nada nesta seção para essa busca."
                : failed && block.source === "drive"
                  ? "Não foi possível carregar esta seção agora."
                  : block.source === "drive"
                    ? "Nenhum item ainda. Adicione arquivos na pasta correspondente do Google Drive."
                    : "Nenhum item cadastrado."}
            </p>
          ))}
      </div>
    </section>
  );
}

export function RepositorioApp() {
  const [data, setData] = useState<TreeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [live, setLive] = useState("");
  const [manual, setManual] = useState<{ title: string; text: string } | null>(null);
  const fallback = useMemo(() => emptyBlocks(), []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await api<TreeResponse>("/api/repositorio/tree"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível ler o Google Drive agora.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  // Região viva: repete a mesma mensagem (ex.: copiar duas vezes) alternando um caractere invisível.
  const announce = useCallback((msg: string) => setLive((prev) => (prev === msg ? `${msg}​` : msg)), []);
  const handlers = useMemo<CopyHandlers>(() => ({ announce, manual: (title, text) => setManual({ title, text }) }), [announce]);

  const blocks = data?.blocks ?? fallback;
  const searching = query.trim() !== "";
  const results = useMemo(
    () => blocks.map((b) => ({ id: b.id, n: countList(filterNodes(b.children, query)) })),
    [blocks, query],
  );
  const found = results.reduce((s, r) => s + r.n, 0);
  const visible = searching ? blocks.filter((b) => results.find((r) => r.id === b.id)!.n > 0) : blocks;
  const allOpen = visible.length > 0 && visible.every((b) => open[b.id]);

  // Resultado da busca para leitores de tela (com atraso para não falar a cada tecla).
  useEffect(() => {
    if (!searching) return;
    const t = window.setTimeout(
      () => announce(found ? `${plural(found, "resultado", "resultados")} em ${plural(visible.length, "seção", "seções")}.` : "Nenhum resultado."),
      500,
    );
    return () => window.clearTimeout(t);
  }, [found, searching, visible.length, announce]);

  const summary = loading
    ? "Lendo o Google Drive…"
    : data
      ? `${plural(data.total, "item", "itens")} no repositório.`
      : "";

  return (
    <div className="repo-app">
      <div className="repo-toolbar">
        <label className="field repo-search">
          <span>Buscar no repositório</span>
          <span className="repo-search-box">
            <Icon name="search" size={18} className="repo-search-ico" />
            <input
              type="text"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              spellCheck={false}
              placeholder="Nome, link ou trecho de mensagem"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            />
            {query && (
              <button type="button" className="repo-search-clear" onClick={() => setQuery("")} aria-label="Limpar busca">
                <Icon name="x" size={18} />
              </button>
            )}
          </span>
        </label>
        <div className="row repo-tools">
          <button type="button" className="btn" disabled={searching || visible.length === 0} onClick={() => setOpen(Object.fromEntries(visible.map((b) => [b.id, !allOpen])))}>
            <Icon name={allOpen ? "minus" : "plus"} size={16} />
            {allOpen ? "Recolher tudo" : "Expandir tudo"}
          </button>
          <button type="button" className="btn" onClick={() => void load()} disabled={loading}>
            <Icon name="refresh" size={16} /> Atualizar
          </button>
        </div>
      </div>
      <p className="muted small repo-summary" aria-busy={loading}>
        {loading && <span className="spinner" aria-hidden />} {summary}
        {searching && !loading && ` ${found ? `${plural(found, "resultado", "resultados")} para a busca.` : ""}`}
      </p>
      <p className="visually-hidden" role="status" aria-live="polite">{live}</p>

      {error && (
        <Alert tone="bad" role="alert" className="repo-alert">
          <p>{error}</p>
          <p className="muted">Links e mensagens prontas continuam disponíveis; as demais seções dependem do Google Drive.</p>
          <button type="button" className="btn sm" onClick={() => void load()}>
            <Icon name="refresh" size={16} /> Tentar de novo
          </button>
        </Alert>
      )}
      {data?.stale && !error && (
        <Alert tone="warn" role="status" className="repo-alert">
          <p>
            Mostrando dados salvos de {new Date(data.generatedAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}: o Google Drive não respondeu agora. Eles podem estar desatualizados.
          </p>
          <button type="button" className="btn sm" onClick={() => void load()}>
            <Icon name="refresh" size={16} /> Tentar de novo
          </button>
        </Alert>
      )}
      {data?.partial && !data.stale && !error && (
        <Alert tone="warn" role="status" className="repo-alert">
          Algumas pastas não puderam ser lidas no Google Drive; a lista pode estar incompleta.
        </Alert>
      )}

      {manual && <ManualCopy title={manual.title} text={manual.text} onClose={() => setManual(null)} />}

      {searching && !loading && found === 0 ? (
        <div className="card repo-none">
          <p>
            Nada encontrado para <strong className="user-text">“{query.trim()}”</strong>.
          </p>
          <button type="button" className="btn sm" onClick={() => setQuery("")}>
            Limpar busca
          </button>
        </div>
      ) : (
        <div className="repo-blocks">
          {visible.map((b) => (
            <BlockView
              key={b.id}
              block={b}
              loading={loading}
              failed={!!error}
              query={query}
              open={!!open[b.id]}
              onToggle={() => setOpen((o) => ({ ...o, [b.id]: !o[b.id] }))}
              h={handlers}
            />
          ))}
        </div>
      )}
    </div>
  );
}
