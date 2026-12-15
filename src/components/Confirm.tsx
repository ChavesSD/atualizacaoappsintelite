"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

type Opts = { title: string; text?: string; confirmLabel?: string; danger?: boolean };

/**
 * Confirmação acessível no lugar de `window.confirm`: usa <dialog> modal (foco preso, Esc cancela, devolve o foco).
 * Uso: `const [confirm, dialog] = useConfirm();` … `if (await confirm({ title: "Excluir?" })) …` e renderize `{dialog}`.
 */
export function useConfirm(): [(o: Opts) => Promise<boolean>, ReactNode] {
  const [opts, setOpts] = useState<Opts | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);

  const confirm = useCallback((o: Opts) => new Promise<boolean>((res) => { resolver.current?.(false); resolver.current = res; setOpts(o); }), []);
  const close = (v: boolean) => { resolver.current?.(v); resolver.current = null; setOpts(null); };

  useEffect(() => () => { resolver.current?.(false); }, []); // desmontou com o diálogo aberto: cancela

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (opts && !d.open) d.showModal();
    if (!opts && d.open) d.close();
  }, [opts]);

  const dialog = (
    <dialog ref={ref} aria-labelledby="confirm-title" onClose={() => { if (resolver.current) close(false); }} style={{ padding: "var(--s-5)", maxWidth: 440 }}>
      {opts && (
        <div className="stack">
          <h2 id="confirm-title">{opts.title}</h2>
          {opts.text && <p className="muted" style={{ margin: 0 }}>{opts.text}</p>}
          <div className="row">
            <button type="button" className="btn" autoFocus onClick={() => close(false)}>Cancelar</button>
            <button type="button" className={`btn ${opts.danger === false ? "primary" : "danger"}`} onClick={() => close(true)}>{opts.confirmLabel ?? "Confirmar"}</button>
          </div>
        </div>
      )}
    </dialog>
  );
  return [confirm, dialog];
}
