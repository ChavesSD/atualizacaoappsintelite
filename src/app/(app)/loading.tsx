import { Skeleton } from "@/components/ui";

/** Esqueleto enquanto uma tela interna carrega (evita tela em branco). */
export default function Loading() {
  return (
    <div className="stack" aria-busy="true" aria-label="Carregando">
      <Skeleton h={36} w="40%" />
      <Skeleton h={120} r={16} />
      <Skeleton h={120} r={16} />
    </div>
  );
}
