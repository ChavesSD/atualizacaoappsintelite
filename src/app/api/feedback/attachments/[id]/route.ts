import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { forbidden, notFound, route } from "@/lib/http";
import { storage } from "@/lib/storage";
import { sniffImage } from "@/lib/upload";
import { canAccessFeedback } from "@/modules/feedback/lib/rules";

export const dynamic = "force-dynamic";

/** Anexo de um feedback: só o remetente, o destinatário e a equipe. */
export const GET = route<{ params: Promise<{ id: string }> }>(async (_req, { params }) => {
  const me = await requireUser();
  const fb = await db.feedback.findUnique({ where: { id: (await params).id }, select: { senderId: true, receiverId: true, attachmentKey: true } });
  if (!fb?.attachmentKey) throw notFound("Anexo não encontrado.");
  if (!canAccessFeedback(me, fb)) throw forbidden();
  const data = await storage().get(fb.attachmentKey);
  const kind = data && sniffImage(data);
  if (!data || !kind) throw notFound("Anexo indisponível.");
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": kind.mime,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
});
