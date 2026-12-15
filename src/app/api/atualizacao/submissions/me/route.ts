import { z } from "zod";
import { clearSubmissionCookie, getSubmissionId } from "@/lib/auth";
import { HttpError, readJson, route, unauthorized } from "@/lib/http";
import { loadView, patchSubmission } from "@/modules/atualizacao/lib/submissions";

export const dynamic = "force-dynamic";

async function me() {
  const id = await getSubmissionId();
  if (!id) throw unauthorized("Nenhum tutorial em andamento neste dispositivo.");
  return id;
}

/** Sem cookie = visitante novo: responde null (não é erro). */
export const GET = route(async () => {
  const id = await getSubmissionId();
  if (!id) return null;
  try {
    return await loadView(id);
  } catch (e) {
    // Envio apagado (ou banco recriado): solta o cookie para o cliente recomeçar em vez de travar por 60 dias.
    if (e instanceof HttpError && e.status === 404) {
      await clearSubmissionCookie();
      return null;
    }
    throw e;
  }
});

const patch = z.object({
  step: z.number().int().min(0).max(20).optional(),
  installed: z.boolean().optional(),
  framing: z
    .object({
      outcome: z.enum(["CORRETO", "INCORRETO", "PRECISA_SUPORTE"]),
      issues: z.array(z.string().max(80)).max(10).default([]),
      notes: z.string().max(1000).optional(),
    })
    .optional(),
  help: z.object({ message: z.string().max(1000).optional(), step: z.string().max(80) }).optional(),
});

export const PATCH = route(async (req) => patchSubmission(await me(), patch.parse(await readJson(req))));
