"use client";
import dynamic from "next/dynamic";

/** Carrega o jogo (three.js / R3F) só no navegador: o bundle fica fora do restante do site. */
const ImersaoApp = dynamic(() => import("@/modules/imersao/ImersaoApp"), {
  ssr: false,
  loading: () => <Carregando />,
});

function Carregando() {
  return (
    <div className="imersao-loading" role="status" aria-busy="true" aria-live="polite">
      Carregando a experiência 3D…
    </div>
  );
}

export default function ImersaoClient() {
  return <ImersaoApp />;
}
