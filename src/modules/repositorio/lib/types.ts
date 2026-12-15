import type { IconName } from "@/components/ui";
import type { NodeType } from "../config";

export type { NodeType };

/** Nó da árvore devolvida pela API: pasta (tem `children`), link, mensagem ou arquivo do Drive. */
export interface RepoNode {
  id: string;
  title: string;
  type?: NodeType;
  /** Endereço de abertura (https). */
  link?: string;
  /** Endereço de download direto (arquivos do Drive). */
  download?: string;
  /** Texto completo (mensagens prontas). */
  text?: string;
  children?: RepoNode[];
  /** Pasta que já abre expandida. */
  defaultOpen?: boolean;
}

export interface RepoBlock {
  id: string;
  title: string;
  icon: IconName;
  accent: string;
  source: "drive" | "static";
  children: RepoNode[];
}

export interface TreeResponse {
  blocks: RepoBlock[];
  /** Total de itens (folhas) em todos os blocos. */
  total: number;
  /** true quando o Drive falhou e os dados vêm do cache antigo (ou parcial). */
  stale: boolean;
  /** true quando alguma subpasta não pôde ser lida e não havia cache (a lista pode estar incompleta). */
  partial: boolean;
  /** Quando os dados foram lidos do Drive (ISO). */
  generatedAt: string;
}
