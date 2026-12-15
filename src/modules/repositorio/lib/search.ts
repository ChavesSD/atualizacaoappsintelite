import type { RepoNode } from "./types";
import { normalizeKey } from "./text";

/** Conta itens “folha” (com link ou texto). */
export function countLeaves(node: Pick<RepoNode, "children" | "link" | "text">): number {
  if (!node.children?.length) return node.link || node.text ? 1 : 0;
  return node.children.reduce((sum, c) => sum + countLeaves(c), 0);
}

export function countList(nodes: RepoNode[]): number {
  return nodes.reduce((sum, n) => sum + countLeaves(n), 0);
}

function matches(node: RepoNode, q: string): boolean {
  return (
    normalizeKey(node.title).includes(q) ||
    (!!node.text && normalizeKey(node.text).includes(q)) ||
    (!!node.link && normalizeKey(node.link).includes(q))
  );
}

/**
 * Filtra a árvore pela busca (sem acento/caixa). Pasta cujo nome casa mostra tudo o que há dentro;
 * senão só os descendentes que casam. Consulta vazia devolve a árvore intacta.
 */
export function filterNodes(nodes: RepoNode[], query: string): RepoNode[] {
  const q = normalizeKey(query);
  if (!q) return nodes;
  const walk = (list: RepoNode[]): RepoNode[] => {
    const out: RepoNode[] = [];
    for (const n of list) {
      if (n.children) {
        if (normalizeKey(n.title).includes(q)) out.push(n);
        else {
          const kids = walk(n.children);
          if (kids.length) out.push({ ...n, children: kids });
        }
      } else if (matches(n, q)) out.push(n);
    }
    return out;
  };
  return walk(nodes);
}
