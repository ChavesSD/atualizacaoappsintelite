import { useEffect, useRef } from "react";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]):not([disabled])';

/**
 * Foco de janela modal: ao abrir, leva o foco para o primeiro controle; Tab/Shift+Tab ficam presos dentro dela
 * (também quando o conteúdo troca e o controle focado some); ao fechar, o foco volta para onde estava.
 * Ligue o `ref` ao contêiner que tem role="dialog" e tabIndex={-1}.
 */
export function useDialogFocus<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const before = document.activeElement as HTMLElement | null;
    const items = () => Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((n) => n.getClientRects().length > 0);
    (items()[0] ?? el).focus({ preventScroll: true });
    // O teclado é escutado no documento: se o controle focado sair da tela, o Tab seguinte ainda é capturado.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const list = items();
      if (!list.length) { e.preventDefault(); el.focus(); return; }
      const first = list[0]!, last = list[list.length - 1]!;
      const active = document.activeElement;
      if (!el.contains(active)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    // Se o conteúdo trocar e o foco cair no <body>, devolve para dentro da janela.
    const mo = new MutationObserver(() => { if (!el.contains(document.activeElement)) (items()[0] ?? el).focus({ preventScroll: true }); });
    mo.observe(el, { childList: true, subtree: true });
    return () => { document.removeEventListener("keydown", onKey); mo.disconnect(); before?.focus?.({ preventScroll: true }); };
  }, []);
  return ref;
}
