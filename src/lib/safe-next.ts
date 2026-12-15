/** Só aceita destinos internos ("/feedback", "/admin"…): bloqueia "//site.com" e "https://…" (redirecionamento aberto). */
export function safeNext(v: string | string[] | undefined): string {
  const s = Array.isArray(v) ? v[0] : v;
  return s && /^\/(?!\/)[\w\-/?=&%.]*$/.test(s) ? s : "/";
}
