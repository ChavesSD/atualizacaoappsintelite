import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { readJson, route } from "@/lib/http";
import { reviewPhoto } from "@/modules/atualizacao/lib/submissions";

const schema = z.object({ review: z.enum(["APROVADA", "REFAZER"]), note: z.string().max(1000).optional() });

export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const me = await requireStaff();
  const b = schema.parse(await readJson(req));
  const id = (await params).id;
  await reviewPhoto(id, b.review, b.note);
  await audit(me, "atualizacao.foto.revisar", id, { revisao: b.review });
  return { ok: true };
});
