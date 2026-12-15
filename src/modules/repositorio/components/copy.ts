/**
 * Copia texto para a área de transferência. Tenta a Clipboard API; se faltar permissão ou contexto seguro,
 * tenta `execCommand("copy")` com um campo temporário. Devolve false se nada funcionar (a tela oferece cópia manual).
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* permissão negada: cai no plano B */
  }
  const el = document.createElement("textarea");
  el.value = text;
  el.setAttribute("readonly", "");
  el.setAttribute("aria-hidden", "true");
  el.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
  document.body.appendChild(el);
  const active = document.activeElement as HTMLElement | null;
  el.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  el.remove();
  active?.focus?.();
  return ok;
}
