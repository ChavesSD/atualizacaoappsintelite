import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { notFound, readJson, route } from "@/lib/http";
import { deleteSubmission, updateByAdmin } from "@/modules/atualizacao/lib/submissions";

export const dynamic = "force-dynamic";

export const GET = route<{ params: Promise<{ id: string }> }>(async (_req, { params }) => {
  await requireStaff();
  const s = await db.submission.findUnique({ where: { id: (await params).id }, include: { photos: { orderBy: { createdAt: "asc" } }, activities: { orderBy: { at: "desc" } } } });
  if (!s) throw notFound();
  return s;
});

const patch = z.object({
  status: z.enum(["ENVIADO", "APROVADO", "PRECISA_AJUSTE"]).optional(),
  adminNotes: z.string().max(4000).optional(),
  confirmed: z.boolean().optional(),
  helpResolved: z.boolean().optional(),
});

export const PATCH = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const me = await requireStaff();
  const id = (await params).id;
  const body = patch.parse(await readJson(req));
  await updateByAdmin(id, body);
  await audit(me, "atualizacao.envio.update", id, { campos: Object.keys(body) });
  return { ok: true };
});

export const DELETE = route<{ params: Promise<{ id: string }> }>(async (_req, { params }) => {
  const me = await requireStaff();
  const id = (await params).id;
  await deleteSubmission(id);
  await audit(me, "atualizacao.envio.delete", id);
  return { ok: true };
});
