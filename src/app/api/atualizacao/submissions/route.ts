import { z } from "zod";
import { setSubmissionCookie } from "@/lib/auth";
import { db } from "@/lib/db";
import { clientIp, HttpError, rateLimit, readJson, route } from "@/lib/http";
import { createSubmission, loadView } from "@/modules/atualizacao/lib/submissions";

const schema = z.object({
  company: z.string().trim().min(2).max(160),
  contactName: z.string().trim().min(2).max(160),
  solution: z.string().max(60).optional(),
});

/** Início do tutorial: cria o envio e guarda um cookie assinado para o cliente retomar de onde parou. */
export const POST = route(async (req) => {
  await rateLimit(`new:${clientIp(req)}`, 10, 60 * 60_000);
  // Teto diário global: protege o armazenamento (fotos ficam no banco) contra criação em massa de envios.
  if ((await db.submission.count({ where: { createdAt: { gte: new Date(Date.now() - 24 * 3_600_000) } } })) >= 400) {
    throw new HttpError(429, "Muitos envios hoje. Tente novamente amanhã ou fale com o suporte.");
  }
  const s = await createSubmission(schema.parse(await readJson(req)));
  await setSubmissionCookie(s.id);
  return loadView(s.id);
});
