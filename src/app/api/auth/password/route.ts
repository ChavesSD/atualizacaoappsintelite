import { z } from "zod";
import { requireUserPending, startSession } from "@/lib/auth";
import { hashPasswordAsync, passwordProblem, verifyPasswordAsync } from "@/lib/crypto";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { HttpError, rateLimit, readJson, route } from "@/lib/http";

const schema = z.object({ current: z.string().min(1).max(200), next: z.string().max(200) });

/** Troca a própria senha. Derruba as outras sessões (tokenVersion) e mantém esta. */
export const POST = route(async (req) => {
  const me = await requireUserPending();
  await rateLimit(`password:${me.id}`, 8, 15 * 60_000);
  const { current, next } = schema.parse(await readJson(req));
  if (!(await verifyPasswordAsync(current, me.passwordHash))) throw new HttpError(400, "A senha atual não confere.");
  const problem = passwordProblem(next, me.role);
  if (problem) throw new HttpError(400, problem);
  if (current === next) throw new HttpError(400, "Escolha uma senha diferente da atual.");
  const updated = await db.user.update({ where: { id: me.id }, data: { passwordHash: await hashPasswordAsync(next), tokenVersion: { increment: 1 }, mustChangePassword: false } });
  await startSession(updated);
  await audit(me, "user.password.change", me.id);
  return { ok: true };
});
