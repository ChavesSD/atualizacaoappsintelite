"use client";
import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui";

export type TabDef<T extends string> = { id: T; label: string; icon: IconName };

/** Abas acessíveis (padrão WAI-ARIA): setas, Home e End movem o foco e ativam; só a aba ativa entra na ordem de Tab. */
export function Tabs<T extends string>({ tabs, active, onChange, label, children }: { tabs: TabDef<T>[]; active: T; onChange: (id: T) => void; label: string; children: ReactNode }) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const i = tabs.findIndex((t) => t.id === active);
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    const id = tabs[next]!.id;
    onChange(id);
    refs.current[id]?.focus();
  }

  return (
    <>
      <div className="fb-tabs" role="tablist" aria-label={label} onKeyDown={onKey}>
        {tabs.map((t) => (
          <button
            key={t.id}
            ref={(el) => { refs.current[t.id] = el; }}
            type="button"
            role="tab"
            id={`fb-tab-${t.id}`}
            aria-selected={active === t.id}
            aria-controls={active === t.id ? `fb-panel-${t.id}` : undefined}
            tabIndex={active === t.id ? 0 : -1}
            className="fb-tab"
            onClick={() => onChange(t.id)}
          >
            <Icon name={t.icon} size={18} />
            <span>{t.label}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`fb-panel-${active}`} aria-labelledby={`fb-tab-${active}`} tabIndex={0} className="fb-panel">
        {children}
      </div>
    </>
  );
}
