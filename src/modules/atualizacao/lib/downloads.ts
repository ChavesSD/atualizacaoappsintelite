import path from "node:path";

/**
 * O aplicativo é híbrido: o mesmo APK serve para o totem e para o painel de chamadas, então há um só download.
 * Download direto: o APK fica na pasta /downloads (vai junto no deploy). Para publicar uma versão nova, troque o arquivo
 * e ajuste `APP`; com `file: null`, só os links curtos aparecem. Os links curtos são editáveis no admin; os abaixo são
 * só o valor inicial.
 */
export const APP = {
  label: "Atendimento Inteligente",
  version: "1.20" as string | null,
  file: "ai-hibrido-1.20.apk" as string | null,
  filename: "AI_Hibrido_1.20.apk" as string | null,
  defaultLinks: ["https://is.gd/aihib20", "https://v.gd/aihib20"],
  /** Padrões de antes da unificação (totem/painel separados): se o banco ainda tiver exatamente estes, passam para o atual. */
  legacyLinks: [
    ["https://is.gd/aihib19", "https://v.gd/aihib19"],
    ["https://bit.ly/aihib15", "https://shre.ink/aihib15"],
    ["https://bit.ly/aitotem26", "https://shre.ink/aitotem26"],
    ["https://bit.ly/aipainel26", "https://shre.ink/aipainel26"],
    ["https://bit.ly/totem2026"],
    ["https://bit.ly/painel26"],
  ] as string[][],
};

export const appFilePath = () => (APP.file ? path.join(process.cwd(), "downloads", APP.file) : null);

/** Valida os links de download cadastrados no admin: somente https, sem credenciais, até 5 por aplicativo. */
export function sanitizeLinks(input: string[]): { ok: true; links: string[] } | { ok: false; reason: string } {
  const links: string[] = [];
  for (const raw of input.map((l) => l.trim()).filter(Boolean)) {
    const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    let u: URL;
    try {
      u = new URL(withScheme);
    } catch {
      return { ok: false, reason: `Link inválido: ${raw}` };
    }
    if (u.protocol !== "https:") return { ok: false, reason: `Use https: ${raw}` };
    if (u.username || u.password) return { ok: false, reason: `Link com usuário/senha não é permitido: ${raw}` };
    if (!links.includes(u.toString())) links.push(u.toString());
  }
  if (links.length > 5) return { ok: false, reason: "No máximo 5 links por aplicativo." };
  return { ok: true, links };
}
