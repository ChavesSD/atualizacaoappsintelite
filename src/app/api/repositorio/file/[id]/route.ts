import { NextResponse } from "next/server";
import { clientIp, notFound, rateLimit, route } from "@/lib/http";
import { driveState, getFileText, isValidFolderId } from "@/modules/repositorio/lib/drive";
import { getTree } from "@/modules/repositorio/lib/tree";

/** Texto de um arquivo público do Drive (até 64 KB), só para arquivos vistos na árvore do Repositório. */
export const GET = route<{ params: Promise<{ id: string }> }>(async (req, ctx) => {
  await rateLimit(`repo:file:${clientIp(req)}`, 60, 60_000);
  const { id } = await ctx.params;
  if (isValidFolderId(id) && !driveState().files.has(id)) await getTree().catch(() => null); // aquece o conjunto de ids
  const text = await getFileText(id);
  if (!text) throw notFound("Texto indisponível.");
  return NextResponse.json({ text }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
});
