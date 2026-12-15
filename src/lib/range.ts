/**
 * Interpreta o cabeçalho Range (um único intervalo). Navegadores e gerenciadores de download do Android usam
 * Range para retomar downloads interrompidos, o que evita "não consegui baixar" em conexões instáveis.
 * Retorna null (sem Range → arquivo inteiro), "invalid" (416) ou o intervalo.
 */
export function parseRange(header: string | null, size: number): { start: number; end: number } | "invalid" | null {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m) return header.includes(",") ? null : "invalid"; // vários intervalos: serve o arquivo inteiro
  if (m[1] === "" && m[2] === "") return "invalid";
  let start: number;
  let end: number;
  if (m[1] === "") {
    const n = Number(m[2]);
    if (n === 0) return "invalid";
    start = Math.max(0, size - n);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (start >= size || start > end) return "invalid";
  return { start, end };
}
