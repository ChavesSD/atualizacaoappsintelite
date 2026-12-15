import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { forbidden, route } from "@/lib/http";
import { canListFor } from "@/modules/feedback/lib/rules";
import { listSent } from "@/modules/feedback/lib/service";

export const dynamic = "force-dynamic";

/** Feedbacks enviados: os próprios; a equipe pode consultar os de outra pessoa (sem os anônimos) com ?userId=. */
export const GET = route(async (req) => {
  const me = await requireUser();
  const userId = z.string().trim().min(1).max(64).catch("").parse(new URL(req.url).searchParams.get("userId") ?? "") || me.id;
  if (!canListFor(me, userId)) throw forbidden("Acesso negado.");
  return listSent(me, userId);
});
