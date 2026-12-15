import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BLOCKS, ROOT_FOLDER_ID } from "@/modules/repositorio/config";
import {
  CACHE_TTL_MS, detectType, driveState, getFileText, isValidFolderId, listFolder, parseEmbeddedFolder, resetDriveState,
} from "@/modules/repositorio/lib/drive";
import { countList, filterNodes } from "@/modules/repositorio/lib/search";
import { getTree, groupByCategory, matchBlock } from "@/modules/repositorio/lib/tree";
import type { RepoNode } from "@/modules/repositorio/lib/types";

// ── HTML de exemplo no formato de drive.google.com/embeddedfolderview (o que googleDrive.js espera) ──
const FOLDER_A = "1AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const FOLDER_B = "1BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB";
const FILE_1 = "1FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF11";
const FILE_2 = "1FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF22";

const folderEntry = (id: string, title: string) =>
  `<div class="flip-entry" id="entry-${id}" tabindex="0" role="link"><div class="flip-entry-info"><a href="https://drive.google.com/drive/folders/${id}" target="_blank"><div class="flip-entry-visual"></div><div class="flip-entry-title">${title}</div></a></div><div class="flip-entry-last-modified"><div>12/4/25</div></div></div>`;
const fileEntry = (id: string, title: string, href = `https://drive.google.com/file/d/${id}/view?usp=drive_web&amp;x=1`) =>
  `<div class="flip-entry" id="entry-${id}" tabindex="0" role="link"><div class="flip-entry-info"><a href="${href}" target="_blank"><div class="flip-entry-thumb"><img src="https://lh3.googleusercontent.com/x" alt="PDF"/></div><div class="flip-entry-title">${title}</div></a></div></div>`;
const page = (...entries: string[]) =>
  `<!DOCTYPE html><html><body class="flip-embedded"><div id="flip-contents"><div class="flip-entries">${entries.join("")}</div></div></body></html>`;
const html = (body: string, status = 200) => new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8" } });

describe("parseEmbeddedFolder", () => {
  it("separa pastas e arquivos, decodifica entidades e saneia o href", () => {
    const out = parseEmbeddedFolder(
      page(folderEntry(FOLDER_A, "APKS"), fileEntry(FILE_1, "Atendimento &amp; Suporte &#233;.pdf"), fileEntry(FILE_2, "Outro.txt", "javascript:alert(1)")),
    );
    expect(out.map((e) => [e.id, e.title, e.isFolder])).toEqual([
      [FOLDER_A, "APKS", true],
      [FILE_1, "Atendimento & Suporte é.pdf", false],
      [FILE_2, "Outro.txt", false],
    ]);
    expect(out[1].href).toBe(`https://drive.google.com/file/d/${FILE_1}/view?usp=drive_web&x=1`);
    expect(out[2].href).toBe(`https://drive.google.com/file/d/${FILE_2}/view`); // href perigoso é descartado
  });
  it("ignora entradas sem título ou com id inválido e devolve vazio para HTML estranho", () => {
    expect(parseEmbeddedFolder(page(folderEntry("curto", "X")))).toEqual([]);
    expect(parseEmbeddedFolder("<html>nada</html>")).toEqual([]);
  });
});

describe("detectType", () => {
  it("usa a extensão, depois o endereço, depois o padrão do bloco", () => {
    expect(detectType("a.APK", "", "document")).toBe("apk");
    expect(detectType("v.mkv", "", "apk")).toBe("video");
    expect(detectType("f.JPG", "", "apk")).toBe("image");
    expect(detectType("r.xlsx", "", "apk")).toBe("document");
    expect(detectType("x.url", "", "apk")).toBe("link");
    expect(detectType("Doc", "https://docs.google.com/document/d/1", "document")).toBe("message");
    expect(detectType("Sem extensão", "https://drive.google.com/file/d/1/view", "video")).toBe("video");
  });
});

describe("categorização por prefixo", () => {
  const tut = BLOCKS.find((b) => b.value === "tutoriais")!;
  const f = (title: string): RepoNode => ({ id: title, title, type: "video", link: "https://x" });
  it("ignora acento e caixa; o resto vai para a categoria padrão", () => {
    const out = groupByCategory(
      [f("AI - Painéis.mp4"), f("treinamento ai suporte.mkv"), f("INSTALACAO DA IMPRESSORA"), f("minipc - excluir.mp4"), f("AVALIZE.mp4"), f("Qualquer coisa.mp4")],
      tut,
    );
    const by = Object.fromEntries(out.map((c) => [c.title, c.children!.map((x) => x.title)]));
    expect(by["Atendimento Inteligente"]).toEqual(["AI - Painéis.mp4", "treinamento ai suporte.mkv"]);
    expect(by["Impressora"]).toEqual(["INSTALACAO DA IMPRESSORA"]);
    expect(by["Mini PC"]).toEqual(["minipc - excluir.mp4"]);
    expect(by["Avalize"]).toEqual(["AVALIZE.mp4"]);
    expect(by["Outros"]).toEqual(["Qualquer coisa.mp4"]);
  });
  it("mantém pastas reais e não agrupa blocos sem categorias", () => {
    const dir: RepoNode = { id: "d", title: "Pasta", children: [] };
    expect(groupByCategory([dir, f("Aicheckin.mp4")], tut).map((n) => n.title)).toEqual(["Aicheckin", "Pasta"]);
    const apks = BLOCKS.find((b) => b.value === "apks")!;
    const nodes = [f("x.apk")];
    expect(groupByCategory(nodes, apks)).toBe(nodes);
  });
  it("encontra o bloco pelo nome da pasta (sem acento/caixa) e ignora pastas desconhecidas", () => {
    expect(matchBlock("APKS")?.value).toBe("apks");
    expect(matchBlock("  documentos ")?.value).toBe("documentos");
    expect(matchBlock("Vídeos")).toBeUndefined();
    expect(matchBlock("Links")).toBeUndefined(); // estático: nunca vem do Drive
  });
});

describe("validação de folderId", () => {
  it("aceita só [A-Za-z0-9_-] com 10 a 100 caracteres", () => {
    expect(isValidFolderId(ROOT_FOLDER_ID)).toBe(true);
    expect(isValidFolderId("a".repeat(10))).toBe(true);
    expect(isValidFolderId("a".repeat(100))).toBe(true);
    for (const bad of ["a".repeat(9), "a".repeat(101), "abc/../defghij", "abc def ghij", "abcdefghij?x=1", "abcdefghij\n", "", 42, null]) {
      expect(isValidFolderId(bad)).toBe(false);
    }
  });
  it("listFolder recusa id inválido e pasta fora da árvore da raiz, sem tocar na rede", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    resetDriveState();
    await expect(listFolder("../etc")).rejects.toMatchObject({ status: 400 });
    await expect(listFolder(FOLDER_A)).rejects.toMatchObject({ status: 404 });
    await expect(getFileText(FILE_1)).rejects.toMatchObject({ status: 404 });
    expect(f).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe("cache, stale-if-error e deduplicação", () => {
  beforeEach(() => {
    resetDriveState();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-01-01T12:00:00Z"));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("usa cache por 5 min, depois busca de novo", async () => {
    const f = vi.fn(async () => html(page(folderEntry(FOLDER_A, "APKS"))));
    vi.stubGlobal("fetch", f);
    expect((await listFolder(ROOT_FOLDER_ID)).stale).toBe(false);
    await listFolder(ROOT_FOLDER_ID);
    expect(f).toHaveBeenCalledTimes(1);
    vi.setSystemTime(Date.now() + CACHE_TTL_MS + 1);
    await listFolder(ROOT_FOLDER_ID);
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("só busca a URL do Drive com o id pedido (https, sem seguir para outro host)", async () => {
    const f = vi.fn(async () => html(page(folderEntry(FOLDER_A, "APKS"))));
    vi.stubGlobal("fetch", f);
    await listFolder(ROOT_FOLDER_ID);
    const url = String((f.mock.calls[0] as unknown[])[0]);
    expect(url).toBe(`https://drive.google.com/embeddedfolderview?id=${ROOT_FOLDER_ID}`);
    // pasta descoberta na raiz passa a ser listável
    await listFolder(FOLDER_A);
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("se o Drive falhar, serve o cache vencido marcado como stale", async () => {
    let fail = false;
    const f = vi.fn(async () => (fail ? html("erro", 503) : html(page(folderEntry(FOLDER_A, "APKS")))));
    vi.stubGlobal("fetch", f);
    await listFolder(ROOT_FOLDER_ID);
    fail = true;
    vi.setSystemTime(Date.now() + CACHE_TTL_MS + 1);
    const out = await listFolder(ROOT_FOLDER_ID);
    expect(out.stale).toBe(true);
    expect(out.entries[0].title).toBe("APKS");
  });

  it("sem cache e com falha (rede ou HTML inesperado), lança erro", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("rede"); }));
    await expect(listFolder(ROOT_FOLDER_ID)).rejects.toThrow();
    resetDriveState();
    vi.stubGlobal("fetch", vi.fn(async () => html("<html>captcha</html>")));
    await expect(listFolder(ROOT_FOLDER_ID)).rejects.toThrow(/inesperada/);
  });

  it("junta requisições simultâneas da mesma pasta em uma só", async () => {
    const f = vi.fn(async () => html(page(folderEntry(FOLDER_A, "APKS"))));
    vi.stubGlobal("fetch", f);
    await Promise.all([listFolder(ROOT_FOLDER_ID), listFolder(ROOT_FOLDER_ID), listFolder(ROOT_FOLDER_ID)]);
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("recusa resposta maior que o limite", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => html("x".repeat(2 * 1024 * 1024 + 10))));
    await expect(listFolder(ROOT_FOLDER_ID)).rejects.toThrow(/grande/);
  });

  it("não segue redirecionamento para fora do Drive", async () => {
    const f = vi.fn(async () => new Response(null, { status: 302, headers: { location: "https://evil.example/x" } }));
    vi.stubGlobal("fetch", f);
    await expect(listFolder(ROOT_FOLDER_ID)).rejects.toThrow();
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("getTree monta os blocos, categoriza e, com o Drive fora do ar, devolve a última árvore como stale", async () => {
    let fail = false;
    const f = vi.fn(async (input: URL | string) => {
      if (fail) return html("erro", 500);
      const id = new URL(String(input)).searchParams.get("id");
      if (id === ROOT_FOLDER_ID) return html(page(folderEntry(FOLDER_A, "TUTORIAIS"), folderEntry(FOLDER_B, "Fora do hub")));
      if (id === FOLDER_A) return html(page(fileEntry(FILE_1, "Avalize.mp4"), fileEntry(FILE_2, "Qualquer.mp4")));
      return html(page());
    });
    vi.stubGlobal("fetch", f);
    const t = await getTree();
    expect(t.stale).toBe(false);
    expect(t.blocks.map((b) => b.title)).toEqual(["Apks", "Documentos", "Imagens", "Links", "Mensagens Prontas", "Tutoriais"]);
    const tut = t.blocks.find((b) => b.id === "tutoriais")!;
    expect(tut.children.map((c) => c.title)).toEqual(["Avalize", "Outros"]);
    expect(countList(tut.children)).toBe(2);
    expect(f.mock.calls.some((c) => String((c as unknown[])[0]).includes(FOLDER_B))).toBe(false); // pasta fora dos blocos não é lida
    // links e mensagens estáticos sempre presentes
    expect(t.blocks.find((b) => b.id === "links")!.children.length).toBeGreaterThan(5);
    expect(t.blocks.find((b) => b.id === "mensagens")!.children[0].text).toBeTruthy();

    fail = true;
    vi.setSystemTime(Date.now() + CACHE_TTL_MS + 1);
    resetFoldersOnly();
    const t2 = await getTree();
    expect(t2.stale).toBe(true);
    expect(countList(t2.blocks.find((b) => b.id === "tutoriais")!.children)).toBe(2);
  });
});

// força a falha no nível da árvore, mesmo sem cache de pastas
function resetFoldersOnly() {
  driveState().folders.clear();
}

describe("busca", () => {
  const tree: RepoNode[] = [
    { id: "1", title: "Aichatz", type: "link", link: "https://aichatz.com.br/login" },
    { id: "2", title: "Encurtados", children: [{ id: "3", title: "Síntese de Voz", type: "link", link: "https://bit.ly/s-voz" }, { id: "4", title: "Auto Start", type: "link", link: "https://bit.ly/a-start" }] },
    { id: "5", title: "Intervalo", type: "message", text: "Estamos em intervalo no momento." },
  ];
  it("filtra sem acento/caixa, em título, link e texto", () => {
    expect(filterNodes(tree, "SINTESE").map((n) => n.title)).toEqual(["Encurtados"]);
    expect(filterNodes(tree, "sintese")[0].children).toHaveLength(1);
    expect(filterNodes(tree, "encurt")[0].children).toHaveLength(2); // pasta que casa mostra tudo
    expect(filterNodes(tree, "no momento").map((n) => n.title)).toEqual(["Intervalo"]);
    expect(filterNodes(tree, "aichatz.com").map((n) => n.title)).toEqual(["Aichatz"]);
    expect(filterNodes(tree, "   ")).toBe(tree);
    expect(filterNodes(tree, "zzz")).toEqual([]);
  });
});
