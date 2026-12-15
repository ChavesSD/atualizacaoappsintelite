import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { badRequest, forbidden, rateLimit, route } from "@/lib/http";
import { db } from "@/lib/db";
import { canManage } from "@/lib/users";
import { MAX_AVATAR_BYTES } from "@/modules/feedback/lib/schemas";
import { removeAvatar, saveAvatar } from "@/modules/feedback/lib/service";

export const dynamic = "force-dynamic";

/** Alvo da operação: a própria conta; a equipe pode agir sobre outra com ?userId=. */
async function target(req: Request) {
  const me = await requireUser();
  const id = z.string().trim().min(1).max(64).catch("").parse(new URL(req.url).searchParams.get("userId") ?? "") || me.id;
  if (id !== me.id) {
    // A equipe só mexe na foto de quem ela gerencia (supervisor: colaboradores; administrador: todos).
    const alvo = await db.user.findUnique({ where: { id }, select: { role: true } });
    if (!alvo || !canManage(me, alvo)) throw forbidden("Você só pode alterar a sua própria foto.");
  }
  return { me, id };
}

/** Envia a foto de perfil (multipart, campo "file"; JPEG, PNG ou WebP, até 2 MB). */
export const POST = route(async (req) => {
  const { me, id } = await target(req);
  await rateLimit(`feedback:avatar:${me.id}`, 20, 10 * 60_000);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw badRequest("Formulário inválido.");
  }
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) throw badRequest("Envie uma imagem.");
  if (file.size > MAX_AVATAR_BYTES) throw badRequest("A foto deve ter no máximo 2 MB.");
  const url = await saveAvatar(id, Buffer.from(await file.arrayBuffer()));
  if (id !== me.id) await audit(me, "feedback.avatar.set", id);
  return { avatarUrl: url };
});

/** Remove a foto de perfil. */
export const DELETE = route(async (req) => {
  const { me, id } = await target(req);
  await removeAvatar(id);
  if (id !== me.id) await audit(me, "feedback.avatar.remove", id);
  return { ok: true };
});
