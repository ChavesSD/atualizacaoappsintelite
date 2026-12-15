/** Chave de comparação: sem acento, sem diferença de caixa, espaços colapsados. */
export function normalizeKey(name: unknown): string {
  return String(name ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export const collator = new Intl.Collator("pt-BR");
export const byTitle = (a: { title: string }, b: { title: string }) => collator.compare(a.title, b.title);
