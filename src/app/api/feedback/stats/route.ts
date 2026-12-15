import type { Sector } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { route } from "@/lib/http";
import { sectorFilterSchema } from "@/modules/feedback/lib/schemas";
import { dashboardStats } from "@/modules/feedback/lib/service";

export const dynamic = "force-dynamic";

/** Indicadores do painel. ?sector=SUPORTE|COMERCIAL|RH|GERAL (sem o parâmetro ou TODOS: todos os setores). */
export const GET = route(async (req) => {
  await requireUser();
  const sector = sectorFilterSchema.parse(new URL(req.url).searchParams.get("sector") ?? undefined);
  return dashboardStats(sector as Sector | "TODOS");
});
