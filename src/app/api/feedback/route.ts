import { requireUser } from "@/lib/auth";
import { badRequest, rateLimit, route } from "@/lib/http";
import { sendFeedbackSchema } from "@/modules/feedback/lib/schemas";
import { createFeedback } from "@/modules/feedback/lib/service";

export const dynamic = "force-dynamic";

/** Envia um feedback. Corpo multipart: receiverId, content, rating, type, anonymous e, opcional, attachment (imagem). */
export const POST = route(async (req) => {
  const me = await requireUser();
  await rateLimit(`feedback:send:${me.id}`, 30, 10 * 60_000);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw badRequest("Formulário inválido.");
  }
  const text = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v : undefined;
  };
  const input = sendFeedbackSchema.parse({
    receiverId: text("receiverId"),
    content: text("content"),
    rating: text("rating"),
    type: text("type"),
    anonymous: text("anonymous"),
  });
  const att = form.get("attachment");
  const created = await createFeedback(me, input, att instanceof File ? att : null);
  return Response.json(created, { status: 201 });
});
