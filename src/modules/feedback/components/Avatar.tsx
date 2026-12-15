"use client";
import { useState } from "react";
import { initials } from "../lib/client";

/** Foto de perfil redonda; sem foto (ou se falhar ao carregar), mostra as iniciais. Decorativa: o nome vem ao lado. */
export function Avatar({ name, url, size = 40 }: { name: string; url: string | null | undefined; size?: number }) {
  const [failed, setFailed] = useState<string | null>(null);
  const show = url && failed !== url;
  return (
    <span className="fb-avatar" style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.38)) }} aria-hidden>
      {show ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" width={size} height={size} onError={() => setFailed(url)} />
      ) : (
        initials(name) || "?"
      )}
    </span>
  );
}
