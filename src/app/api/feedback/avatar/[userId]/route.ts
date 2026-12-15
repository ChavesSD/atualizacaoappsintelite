import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { notFound, route } from "@/lib/http";
import { storage } from "@/lib/storage";
import { sniffImage } from "@/lib/upload";

export const dynamic = "force-dynamic";

/** Foto de perfil: qualquer usuário logado. O endereço traz a chave (?v=), então o cache privado não mostra foto antiga. */
export const GET = route<{ params: Promise<{ userId: string }> }>(async (_req, { params }) => {
  await requireUser();
  const u = await db.user.findUnique({ where: { id: (await params).userId }, select: { avatarKey: true } });
  if (!u?.avatarKey) throw notFound("Sem foto.");
  const data = await storage().get(u.avatarKey);
  const kind = data && sniffImage(data);
  if (!data || !kind) throw notFound("Sem foto.");
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": kind.mime,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
});
