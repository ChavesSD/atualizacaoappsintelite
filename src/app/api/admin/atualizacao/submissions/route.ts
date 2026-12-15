import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";
import { badRequest, route } from "@/lib/http";
import { computeStats } from "@/modules/atualizacao/lib/stats";

export const dynamic = "force-dynamic";

/** Lista de envios + indicadores calculados dos registros reais. Filtros: status, busca, período. */
export const GET = route(async (req) => {
  await requireStaff();
  const q = new URL(req.url).searchParams;
  const from = q.get("from") && /^\d{4}-\d{2}-\d{2}$/.test(q.get("from")!) ? new Date(`${q.get("from")}T00:00:00Z`) : undefined;
  const to = q.get("to") && /^\d{4}-\d{2}-\d{2}$/.test(q.get("to")!) ? new Date(`${q.get("to")}T23:59:59.999Z`) : undefined;
  const status = q.get("status") || undefined;
  if (status && !z.enum(["EM_ANDAMENTO", "ENVIADO", "PRECISA_AJUSTE", "APROVADO"]).safeParse(status).success) throw badRequest("Status inválido.");
  const search = q.get("q")?.trim();
  // Indicadores: sempre sobre o período escolhido (sem o filtro de status/busca, senão o funil muda com o filtro).
  const rows = await db.submission.findMany({
    where: (from || to) ? { createdAt: { gte: from, lte: to } } : {},
    orderBy: { updatedAt: "desc" },
    include: { photos: true },
    take: 5000,
  });
  const all = rows.map(({ photos, ...s }) => ({ ...s, pendingPhotos: photos.filter((p) => p.review === "PENDENTE").length, photoCount: photos.length }));
  const termo = search?.toLowerCase();
  const items = all
    .filter((r) => (!status || r.status === status) && (!termo || r.company.toLowerCase().includes(termo) || r.contactName.toLowerCase().includes(termo)))
    .slice(0, 500);
  return { items, stats: computeStats(all) };
});
