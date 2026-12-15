/**
 * Leitura da pasta pública do Google Drive, feita NO SERVIDOR (antes era no navegador, via proxy).
 *
 * - O Drive não tem API sem chave para pastas públicas; lemos o HTML de `embeddedfolderview` e extraímos as entradas.
 * - Só são listadas pastas descobertas a partir da pasta raiz configurada (nunca vira proxy aberto do Drive).
 * - Cache em memória (5 min), servir cache velho se o Drive falhar e uma única requisição por pasta ao mesmo tempo.
 * - Nunca devolvemos HTML bruto: apenas entradas tipadas.
 */
import { HttpError } from "@/lib/http";
import { ROOT_FOLDER_ID, type NodeType } from "../config";

export const FOLDER_ID_RE = /^[A-Za-z0-9_-]{10,100}$/;
export const CACHE_TTL_MS = 5 * 60 * 1000;
export const FETCH_TIMEOUT_MS = 8000;
export const MAX_HTML_BYTES = 2 * 1024 * 1024;
export const MAX_TEXT_BYTES = 64 * 1024;
const MAX_CONCURRENT = 6;
const MAX_KNOWN_IDS = 20000;
const MAX_REDIRECTS = 3;
const USER_AGENT = "Mozilla/5.0 (compatible; SuportHub/1.0)";
/** Hospedagens de onde o servidor aceita ler (apenas https). */
const READ_HOSTS = new Set(["drive.google.com", "drive.usercontent.google.com"]);
/** Hospedagens aceitas nos links de abertura devolvidos ao navegador. */
const OPEN_HOSTS = new Set(["drive.google.com", "docs.google.com"]);

export interface DriveEntry {
  id: string;
  title: string;
  href: string;
  isFolder: boolean;
}

export interface FolderListing {
  entries: DriveEntry[];
  /** true se o Drive falhou e estas entradas vêm do cache vencido. */
  stale: boolean;
}

export const isValidFolderId = (id: unknown): id is string => typeof id === "string" && FOLDER_ID_RE.test(id);

// ───────────────────────── interpretação do HTML ─────────────────────────

const NAMED_ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeHtmlEntities(text: string): string {
  return text.replace(/&(?:#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6})|([a-zA-Z]+));/g, (m, dec, hex, name) => {
    if (name) return NAMED_ENTITIES[name] ?? m;
    const code = dec ? parseInt(dec, 10) : parseInt(hex, 16);
    try {
      return String.fromCodePoint(code);
    } catch {
      return m;
    }
  });
}

const FOLDER_HINT = /\/folders\//i;
const FILE_HINT = /\/file\/d\//i;

function safeHref(raw: string, id: string, isFolder: boolean): string {
  try {
    const u = new URL(raw);
    if (u.protocol === "https:" && OPEN_HOSTS.has(u.hostname)) return u.toString();
  } catch {
    /* cai no endereço montado abaixo */
  }
  return isFolder ? `https://drive.google.com/drive/folders/${id}` : `https://drive.google.com/file/d/${id}/view`;
}

/** Extrai pastas e arquivos do HTML de `embeddedfolderview` (mesma lógica do sistema antigo). */
export function parseEmbeddedFolder(html: string): DriveEntry[] {
  const entries: DriveEntry[] = [];
  const rx =
    /<div class="flip-entry" id="entry-([^"]+)"[\s\S]*?<a href="([^"]+)"[\s\S]*?<div class="flip-entry-title">([^<]*)<\/div>/gi;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(html)) !== null) {
    const id = m[1];
    const rawHref = decodeHtmlEntities(m[2]);
    const title = decodeHtmlEntities(m[3]).trim();
    if (!id || !title || !isValidFolderId(id)) continue;
    const isFolder = FOLDER_HINT.test(rawHref) && !FILE_HINT.test(rawHref);
    entries.push({ id, title, href: safeHref(rawHref, id, isFolder), isFolder });
  }
  return entries;
}

/** Tipo do item pelo nome do arquivo e pelo endereço (porte de `detectType`). */
export function detectType(fileName: string, href: string, defaultType: NodeType): NodeType {
  const lower = String(fileName || "").toLowerCase();
  if (lower.endsWith(".apk")) return "apk";
  if (/\.(mp4|webm|mkv|mov|avi)$/i.test(lower)) return "video";
  if (/\.(png|jpe?g|gif|webp|svg|bmp|ico)$/i.test(lower)) return "image";
  if (/\.(pdf|docx?|xlsx?|pptx?|odt|ods|txt|md|csv|rtf)$/i.test(lower)) return "document";
  if (/\.(url|html|htm)$/i.test(lower)) return "link";
  if (/docs\.google\.com\/document/i.test(href || "")) return "message";
  if (/docs\.google\.com\/spreadsheets|forms|presentation/i.test(href || "")) return "link";
  return defaultType;
}

// ───────────────────────── estado (cache) ─────────────────────────

interface DriveState {
  folders: Map<string, { at: number; entries: DriveEntry[] }>;
  texts: Map<string, { at: number; text: string }>;
  /** Ids de pastas descobertas a partir da raiz (únicas listáveis). */
  reachable: Set<string>;
  /** Ids de arquivos vistos em listagens (únicos cujo texto pode ser lido). */
  files: Set<string>;
  inflightFolders: Map<string, Promise<FolderListing>>;
  inflightTexts: Map<string, Promise<string>>;
  active: number;
  queue: Array<() => void>;
  /** Usados por tree.ts. */
  tree?: { at: number; ttl: number; data: unknown };
  inflightTree?: Promise<unknown>;
}

const g = globalThis as unknown as { __repoDrive?: DriveState };
export function driveState(): DriveState {
  return (g.__repoDrive ??= {
    folders: new Map(),
    texts: new Map(),
    reachable: new Set(),
    files: new Set(),
    inflightFolders: new Map(),
    inflightTexts: new Map(),
    active: 0,
    queue: [],
  });
}

/** Zera cache e conjuntos (testes). */
export function resetDriveState() {
  g.__repoDrive = undefined;
}

async function limited<T>(fn: () => Promise<T>): Promise<T> {
  const s = driveState();
  if (s.active >= MAX_CONCURRENT) await new Promise<void>((resolve) => s.queue.push(resolve));
  s.active++;
  try {
    return await fn();
  } finally {
    s.active--;
    s.queue.shift()?.();
  }
}

// ───────────────────────── rede ─────────────────────────

/** Lê o corpo como texto UTF-8, abortando se passar de `max` bytes. */
async function readLimited(res: Response, max: number): Promise<string> {
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len > max) {
    await res.body?.cancel().catch(() => {});
    throw new Error("Resposta grande demais.");
  }
  if (!res.body) return "";
  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let total = 0;
  let out = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel().catch(() => {});
      throw new Error("Resposta grande demais.");
    }
    out += decoder.decode(value, { stream: true });
  }
  return out + decoder.decode();
}

/** GET com timeout; cada redirecionamento é validado (https + hospedagem do Drive). Devolve texto e content-type. */
async function safeGet(url: string, max: number): Promise<{ text: string; contentType: string }> {
  let current = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const u = new URL(current);
    if (u.protocol !== "https:" || !READ_HOSTS.has(u.hostname)) throw new Error("Endereço não permitido.");
    const res = await fetch(u, {
      redirect: "manual",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,text/plain;q=0.9,*/*;q=0.5", "Accept-Language": "pt-BR,pt;q=0.9" },
      cache: "no-store",
    });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      await res.body?.cancel().catch(() => {});
      if (!loc) throw new Error("Redirecionamento inválido.");
      current = new URL(loc, u).toString();
      continue;
    }
    if (!res.ok) {
      await res.body?.cancel().catch(() => {});
      throw new Error(`Drive respondeu ${res.status}.`);
    }
    return { text: await readLimited(res, max), contentType: res.headers.get("content-type") ?? "" };
  }
  throw new Error("Redirecionamentos demais.");
}

function remember(set: Set<string>, id: string) {
  if (set.size < MAX_KNOWN_IDS) set.add(id);
}

// ───────────────────────── pastas ─────────────────────────

async function fetchFolder(folderId: string): Promise<DriveEntry[]> {
  const { text: html } = await limited(() =>
    safeGet(`https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}`, MAX_HTML_BYTES),
  );
  if (!/flip-entries|flip-contents|flip-entry/i.test(html)) throw new Error("Resposta inesperada do Drive.");
  return parseEmbeddedFolder(html);
}

/**
 * Lista uma pasta. Só aceita a raiz configurada ou pastas já descobertas a partir dela.
 * Se o Drive falhar e houver cache (mesmo vencido), devolve o cache com `stale: true`.
 */
export async function listFolder(folderId: string): Promise<FolderListing> {
  if (!isValidFolderId(folderId)) throw new HttpError(400, "Identificador de pasta inválido.");
  const s = driveState();
  if (folderId !== ROOT_FOLDER_ID && !s.reachable.has(folderId)) throw new HttpError(404, "Pasta não encontrada.");

  const hit = s.folders.get(folderId);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return { entries: hit.entries, stale: false };

  const pending = s.inflightFolders.get(folderId);
  if (pending) return pending;

  const p = (async (): Promise<FolderListing> => {
    try {
      const entries = await fetchFolder(folderId);
      s.folders.set(folderId, { at: Date.now(), entries });
      for (const e of entries) remember(e.isFolder ? s.reachable : s.files, e.id);
      return { entries, stale: false };
    } catch (err) {
      if (hit) return { entries: hit.entries, stale: true };
      throw err;
    } finally {
      s.inflightFolders.delete(folderId);
    }
  })();
  s.inflightFolders.set(folderId, p);
  return p;
}

// ───────────────────────── texto de arquivos ─────────────────────────

/**
 * Lê o texto de um arquivo público já visto em alguma listagem (limite de 64 KB, só texto).
 * Devolve "" quando indisponível (o Drive às vezes responde HTML de confirmação de download).
 */
export async function getFileText(fileId: string): Promise<string> {
  if (!isValidFolderId(fileId)) throw new HttpError(400, "Identificador de arquivo inválido.");
  const s = driveState();
  if (!s.files.has(fileId)) throw new HttpError(404, "Arquivo não encontrado.");

  const hit = s.texts.get(fileId);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.text;
  const pending = s.inflightTexts.get(fileId);
  if (pending) return pending;

  const p = (async () => {
    try {
      const { text: raw, contentType } = await limited(() =>
        safeGet(`https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`, MAX_TEXT_BYTES),
      );
      if (contentType && !/^text\/|json|xml|octet-stream|binary/i.test(contentType)) return "";
      const text = raw.trim();
      const out = !text || /^<!doctype|^<html/i.test(text) || text.includes("\u0000") ? "" : text;
      if (s.texts.size > 200) s.texts.clear();
      s.texts.set(fileId, { at: Date.now(), text: out });
      return out;
    } catch {
      return hit?.text ?? "";
    } finally {
      s.inflightTexts.delete(fileId);
    }
  })();
  s.inflightTexts.set(fileId, p);
  return p;
}
