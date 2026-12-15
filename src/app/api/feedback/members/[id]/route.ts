import { requireStaff } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { forbidden, notFound, readJson, route } from "@/lib/http";
import { canEditPerformance } from "@/modules/feedback/lib/rules";
import { memberPatchSchema } from "@/modules/feedback/lib/schemas";
import { updatePerformance } from "@/modules/feedback/lib/service";

export const dynamic = "force-dynamic";

/** A equipe edita as skills (0–5) e a taxa de resolução (0–100). Supervisor edita colaboradores; administrador, qualquer conta. */
export const PATCH = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const me = await requireStaff();
  const patch = memberPatchSchema.parse(await readJson(req));
  const target = await db.user.findUnique({ where: { id: (await params).id }, select: { id: true, role: true, skills: true, resolutionRate: true, active: true } });
  if (!target || !target.active) throw notFound("Usuário não encontrado.");
  if (!canEditPerformance(me, target)) throw forbidden("Você só pode editar o desempenho de colaboradores.");
  const member = await updatePerformance(target, patch);
  await audit(me, "feedback.member.update", target.id, { skills: patch.skills ?? null, resolutionRate: patch.resolutionRate ?? null });
  return member;
});
