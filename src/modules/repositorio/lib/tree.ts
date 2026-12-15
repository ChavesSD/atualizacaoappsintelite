/** Monta a árvore do Repositório (blocos do Drive + links e mensagens estáticos), com cache e stale-if-error. */
import { HttpError } from "@/lib/http";
import { BLOCKS, ROOT_FOLDER_ID, type BlockConfig, type NodeType } from "../config";
import { CACHE_TTL_MS, detectType, driveState, getFileText, listFolder, type DriveEntry } from "./drive";
import { countList } from "./search";
import { toBlock } from "./static-blocks";
import { byTitle, normalizeKey } from "./text";
import type { RepoNode, TreeResponse } from "./types";

/** Quando há falha, tentamos de novo mais cedo (sem martelar o Drive). */
const RETRY_MS = 30 * 1000;

interface Track {
  stale: boolean;
  failed: number;
}

export function matchBlock(folderName: string): BlockConfig | undefined {
  const key = normalizeKey(folderName);
  return BLOCKS.find((b) => b.source !== "static" && b.folderNames?.some((n) => normalizeKey(n) === key));
}

/**
 * Agrupa em pastas virtuais os arquivos soltos na raiz do bloco, conforme `block.categories`
 * (prefixo sem acento/caixa; o resto vai para `fallbackCategory`). Pastas reais são mantidas.
 */
export function groupByCategory(nodes: RepoNode[], block: BlockConfig): RepoNode[] {
  if (!block.categories?.length) return nodes;
  const folders = nodes.filter((n) => n.children);
  const files = nodes.filter((n) => !n.children);
  const groups = new Map<string, RepoNode[]>();
  for (const file of files) {
    const key = normalizeKey(file.title);
    const cat = block.categories.find((c) => c.prefixes.some((p) => key.startsWith(normalizeKey(p))));
    const title = cat?.title || block.fallbackCategory || "Outros";
    if (!groups.has(title)) groups.set(title, []);
    groups.get(title)!.push(file);
  }
  const grouped: RepoNode[] = [...groups].map(([title, children]) => ({
    id: `cat:${block.value}:${normalizeKey(title)}`,
    title,
    children,
  }));
  return [...folders, ...grouped].sort(byTitle);
}

function parseInternetShortcut(text: string): string {
  const m = text.match(/^\s*URL\s*=\s*(.+)\s*$/im);
  return m ? m[1].trim() : "";
}
const firstUrlInText = (text: string): string => text.match(/https?:\/\/[^\s<>"']+/i)?.[0] ?? "";

async function enrichLeaf(node: RepoNode, entry: DriveEntry, type: NodeType) {
  if (type === "message") {
    const text = await getFileText(entry.id);
    if (text) {
      const url = firstUrlInText(text);
      // Se o “texto” for só um link, trata como link
      if (url && url === text.trim()) {
        node.link = url;
        node.type = "link";
      } else {
        node.text = text;
        node.type = "message";
      }
      return;
    }
  }
  if (type === "link") {
    const lower = entry.title.toLowerCase();
    if (/\.(url|txt|md)$/i.test(lower)) {
      const text = await getFileText(entry.id);
      const href = lower.endsWith(".url") ? parseInternetShortcut(text) : firstUrlInText(text) || text;
      if (href && /^https?:\/\//i.test(href)) {
        node.link = href;
        node.type = "link";
        return;
      }
    }
  }
  node.link = entry.href;
}

async function buildFolder(folderId: string, defaultType: NodeType, visited: Set<string>, track: Track): Promise<RepoNode[]> {
  if (visited.has(folderId)) return [];
  visited.add(folderId);
  const { entries, stale } = await listFolder(folderId);
  if (stale) track.stale = true;

  const nodes = await Promise.all(
    entries.map(async (entry): Promise<RepoNode> => {
      if (entry.isFolder) {
        // Subpasta com falha não derruba o restante da árvore
        const children = await buildFolder(entry.id, defaultType, visited, track).catch(() => {
          track.failed++;
          return [] as RepoNode[];
        });
        return { id: `dir:${entry.id}`, title: entry.title, children };
      }
      const type = detectType(entry.title, entry.href, defaultType);
      const node: RepoNode = { id: `file:${entry.id}`, title: entry.title, type };
      await enrichLeaf(node, entry, type);
      if (node.link === entry.href && type !== "link" && type !== "message") {
        node.download = `https://drive.google.com/uc?export=download&id=${entry.id}`;
      }
      return node;
    }),
  );
  return nodes.sort(byTitle);
}

async function build(track: Track): Promise<TreeResponse> {
  const visited = new Set<string>([ROOT_FOLDER_ID]);
  const { entries: rootEntries, stale } = await listFolder(ROOT_FOLDER_ID);
  if (stale) track.stale = true;

  const byBlock = new Map<string, RepoNode[]>();
  await Promise.all(
    rootEntries
      .filter((e) => e.isFolder)
      .map(async (entry) => {
        const block = matchBlock(entry.title);
        if (!block) return;
        const children = await buildFolder(entry.id, block.defaultType, visited, track).catch(() => {
          track.failed++;
          return [] as RepoNode[];
        });
        byBlock.set(block.value, groupByCategory(children, block));
      }),
  );

  const blocks = BLOCKS.map((b) => toBlock(b, b.source === "static" ? undefined : (byBlock.get(b.value) ?? []))).sort(byTitle);
  return {
    blocks,
    total: countList(blocks.flatMap((b) => b.children)),
    stale: false,
    partial: false,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Árvore completa. Cache de 5 min; se o Drive falhar, serve a última árvore boa marcada `stale`
 * (e tenta de novo em 30 s). Sem cache nenhum e com a raiz fora do ar, lança 502.
 */
export async function getTree(): Promise<TreeResponse> {
  const s = driveState();
  const cached = s.tree as { at: number; ttl: number; data: TreeResponse } | undefined;
  if (cached && Date.now() - cached.at < cached.ttl) return cached.data;
  if (s.inflightTree) return s.inflightTree as Promise<TreeResponse>;

  const p = (async (): Promise<TreeResponse> => {
    const track: Track = { stale: false, failed: 0 };
    const keepOld = (): TreeResponse | null => {
      if (!cached) return null;
      const data = { ...cached.data, stale: true };
      s.tree = { at: Date.now(), ttl: RETRY_MS, data };
      return data;
    };
    try {
      const data = await build(track);
      if (track.stale || track.failed > 0) {
        const old = keepOld();
        if (old) return old;
        const degraded = { ...data, stale: track.stale, partial: track.failed > 0 };
        s.tree = { at: Date.now(), ttl: RETRY_MS, data: degraded };
        return degraded;
      }
      s.tree = { at: Date.now(), ttl: CACHE_TTL_MS, data };
      return data;
    } catch (err) {
      const old = keepOld();
      if (old) return old;
      if (err instanceof HttpError) throw err;
      throw new HttpError(502, "Não foi possível ler o Google Drive agora. Tente novamente em instantes.");
    } finally {
      s.inflightTree = undefined;
    }
  })();
  s.inflightTree = p;
  return p;
}
