"use client";

import { useState } from "react";
import { Icon, type IconName } from "@/components/ui";
import { countLeaves } from "../lib/search";
import type { NodeType, RepoNode } from "../lib/types";
import { copyText } from "./copy";

const TYPE_ICON: Record<NodeType, IconName> = {
  apk: "phone",
  document: "file",
  image: "image",
  video: "play",
  link: "link",
  message: "message",
};
const TYPE_LABEL: Record<NodeType, string> = {
  apk: "Aplicativo",
  document: "Documento",
  image: "Imagem",
  video: "Vídeo",
  link: "Link",
  message: "Mensagem",
};

export interface CopyHandlers {
  /** Anuncia o resultado para leitores de tela (região aria-live). */
  announce: (msg: string) => void;
  /** Abre o plano B (cópia manual) quando a cópia automática falha. */
  manual: (title: string, text: string) => void;
}

function CopyButton({ text, title, kind, h }: { text: string; title: string; kind: "link" | "message"; h: CopyHandlers }) {
  const [done, setDone] = useState(false);
  async function onClick() {
    if (await copyText(text)) {
      setDone(true);
      h.announce(kind === "link" ? `Endereço de ${title} copiado.` : `Mensagem ${title} copiada.`);
      window.setTimeout(() => setDone(false), 2000);
    } else {
      h.announce("Não foi possível copiar automaticamente. Selecione o texto na caixa que abriu e copie.");
      h.manual(title, text);
    }
  }
  return (
    <button type="button" className="btn sm" onClick={onClick}>
      <Icon name={done ? "check" : "copy"} size={16} />
      {done ? "Copiado" : "Copiar"}
      <span className="visually-hidden"> {kind === "link" ? "endereço de" : "mensagem"} {title}</span>
    </button>
  );
}

function ExternalLink({ href, title, label, icon }: { href: string; title: string; label: string; icon: IconName }) {
  return (
    <a className="btn sm" href={href} target="_blank" rel="noopener noreferrer">
      <Icon name={icon} size={16} />
      {label}
      <span className="visually-hidden"> {title} (abre em nova aba)</span>
    </a>
  );
}

/** Prévia sem repetir o título (a 1ª linha das mensagens costuma ser ele). */
function preview(title: string, text: string): string {
  const t = text.trim();
  const [first, ...rest] = t.split("\n");
  const body = first.trim() === title.trim() ? rest.join(" ") : t;
  return body.replace(/\s+/g, " ").trim();
}

function Row({ node, h }: { node: RepoNode; h: CopyHandlers }) {
  const [open, setOpen] = useState(false);
  const isMessage = !!node.text;
  const type: NodeType = node.type ?? (isMessage ? "message" : "document");
  const icon = TYPE_ICON[isMessage ? "message" : type === "message" ? "link" : type];
  const isLink = type === "link" || (type === "message" && !isMessage);
  const textId = `repo-txt-${node.id.replace(/[^A-Za-z0-9_-]/g, "_")}`;
  return (
    <li className="repo-row">
      <span className="repo-ico" aria-hidden>
        <Icon name={icon} size={20} />
      </span>
      <div className="repo-row-main">
        <span className="repo-row-title">
          {node.title}
          <span className="visually-hidden"> — {TYPE_LABEL[isMessage ? "message" : isLink ? "link" : type]}</span>
        </span>
        {isMessage ? (
          <span className="repo-row-sub clamp">{preview(node.title, node.text!)}</span>
        ) : isLink && node.link ? (
          <span className="repo-row-sub">{node.link}</span>
        ) : null}
      </div>
      <div className="repo-row-actions">
        {isMessage ? (
          <>
            <button type="button" className="btn sm" aria-expanded={open} aria-controls={textId} onClick={() => setOpen((v) => !v)}>
              <Icon name="chevron" size={16} className={open ? "repo-chev open" : "repo-chev"} />
              {open ? "Ocultar texto" : "Ver texto"}
              <span className="visually-hidden"> de {node.title}</span>
            </button>
            <CopyButton text={node.text!} title={node.title} kind="message" h={h} />
          </>
        ) : (
          <>
            {node.link && <ExternalLink href={node.link} title={node.title} label="Abrir" icon="external" />}
            {node.download && <ExternalLink href={node.download} title={node.title} label="Baixar" icon="download" />}
            {isLink && node.link && <CopyButton text={node.link} title={node.title} kind="link" h={h} />}
          </>
        )}
      </div>
      {isMessage && open && (
        <pre id={textId} className="repo-pre user-text">
          {node.text}
        </pre>
      )}
    </li>
  );
}

/** Lista recursiva de pastas (botões com aria-expanded) e itens. `forceOpen` abre tudo (busca ativa). */
export function Tree({ nodes, forceOpen, h }: { nodes: RepoNode[]; forceOpen: boolean; h: CopyHandlers }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  return <NodeList nodes={nodes} forceOpen={forceOpen} h={h} open={open} setOpen={setOpen} />;
}

type OpenMap = Record<string, boolean>;

function NodeList({ nodes, forceOpen, h, open, setOpen }: { nodes: RepoNode[]; forceOpen: boolean; h: CopyHandlers; open: OpenMap; setOpen: (f: (o: OpenMap) => OpenMap) => void }) {
  return (
    <ul className="repo-list">
      {nodes.map((n) => {
        if (!n.children) return <Row key={n.id} node={n} h={h} />;
        const isOpen = forceOpen || (open[n.id] ?? n.defaultOpen ?? false);
        const listId = `repo-dir-${n.id.replace(/[^A-Za-z0-9_-]/g, "_")}`;
        return (
          <li key={n.id}>
            <button
              type="button"
              className="repo-folder"
              aria-expanded={isOpen}
              aria-controls={listId}
              onClick={() => setOpen((o) => ({ ...o, [n.id]: !isOpen }))}
            >
              <Icon name="folder" size={20} className="repo-ico" />
              <span className="repo-row-title grow">{n.title}</span>
              <span className="repo-count sm">
                {countLeaves(n)}
                <span className="visually-hidden"> itens</span>
              </span>
              <Icon name="chevron" size={18} className={isOpen ? "repo-chev open" : "repo-chev"} />
            </button>
            <div id={listId} hidden={!isOpen}>
              {isOpen &&
                (n.children.length ? (
                  <NodeList nodes={n.children} forceOpen={forceOpen} h={h} open={open} setOpen={setOpen} />
                ) : (
                  <p className="repo-empty small">Pasta vazia.</p>
                ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
