import { requireUser } from "@/lib/auth";
import { forbidden, route } from "@/lib/http";
import { deleteFeedback } from "@/modules/feedback/lib/service";

export const dynamic = "force-dynamic";

/** Exclui um feedback: equipe, remetente ou destinatário. */
export const DELETE = route<{ params: Promise<{ id: string }> }>(async (_req, { params }) => {
  const me = await requireUser();
  const done = await deleteFeedback((await params).id, me);
  if (!done) throw forbidden("Sem permissão para excluir este feedback.");
  return { ok: true };
});
