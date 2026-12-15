/** Blocos montados só com os dados estáticos (links e mensagens) — usados no servidor e no navegador. */
import { BLOCKS, STATIC_LINKS, STATIC_MESSAGES, type BlockConfig, type StaticLink } from "../config";
import { byTitle } from "./text";
import type { RepoBlock, RepoNode } from "./types";

function mapLink(item: StaticLink, prefix: string): RepoNode {
  if (item.children?.length) {
    return {
      id: `${prefix}:folder`,
      title: item.title,
      defaultOpen: true,
      children: item.children
        .slice()
        .sort(byTitle)
        .map((child, i) => mapLink(child, `${prefix}:${i}`)),
    };
  }
  return { id: `${prefix}:link`, title: item.title, link: item.url, type: "link" };
}

export function staticChildren(block: BlockConfig): RepoNode[] {
  if (block.source !== "static") return [];
  if (block.value === "links") return STATIC_LINKS.slice().sort(byTitle).map((l, i) => mapLink(l, `static-link:${i}`));
  if (block.value === "mensagens") {
    return STATIC_MESSAGES.slice()
      .sort(byTitle)
      .map((m, i) => ({ id: `static-message:${i}`, title: m.title, text: m.text, type: "message" as const }));
  }
  return [];
}

export function toBlock(block: BlockConfig, children: RepoNode[] = staticChildren(block)): RepoBlock {
  return { id: block.value, title: block.title, icon: block.icon, accent: block.accent, source: block.source ?? "drive", children };
}

/** Todos os blocos; os do Drive vazios. Serve de esqueleto enquanto a API responde. */
export function emptyBlocks(): RepoBlock[] {
  return BLOCKS.map((b) => toBlock(b)).sort(byTitle);
}
