import { NextResponse } from "next/server";
import { clientIp, rateLimit, route } from "@/lib/http";
import { getTree } from "@/modules/repositorio/lib/tree";

/** Árvore do Repositório (blocos do Drive + links e mensagens). Pública, com cache de borda. */
export const GET = route(async (req) => {
  await rateLimit(`repo:tree:${clientIp(req)}`, 60, 60_000);
  const data = await getTree();
  const degraded = data.stale || data.partial;
  return NextResponse.json(data, {
    headers: {
      "Cache-Control": degraded ? "public, s-maxage=30" : "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
});
