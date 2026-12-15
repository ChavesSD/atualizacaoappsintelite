"use client";
import { useEffect } from "react";
import { BrandBar, BrandFooter } from "@/components/Brand";

/** Falha inesperada em qualquer tela: mensagem clara e uma saída (tentar de novo ou voltar ao início). */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[ui] erro não tratado", error.digest ?? "", error);
  }, [error]);
  return (
    <>
      <BrandBar />
      <main className="container" style={{ paddingTop: 32 }}>
        <div className="card stack" role="alert">
          <h1>Algo deu errado</h1>
          <p className="muted">Não foi possível carregar esta tela. Tente de novo; se continuar, volte ao início ou avise o suporte{error.digest ? ` (código ${error.digest})` : ""}.</p>
          <div className="row">
            <button type="button" className="btn primary" onClick={reset}>Tentar de novo</button>
            <a className="btn" href="/">Ir para o início</a>
          </div>
        </div>
      </main>
      <BrandFooter />
    </>
  );
}
