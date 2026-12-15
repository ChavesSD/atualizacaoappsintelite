import { z } from "zod";
import { db } from "@/lib/db";
import { startSession } from "@/lib/auth";
import { DUMMY_HASH, verifyPasswordAsync } from "@/lib/crypto";
import { clientIp, HttpError, rateLimit, readJson, resetRateLimit, route } from "@/lib/http";
import { normalizeUsername, toPublicUser } from "@/lib/users";

const schema = z.object({ username: z.string().trim().min(1).max(200), password: z.string().min(1).max(200) });

export const POST = route(async (req) => {
  const ip = clientIp(req);
  const body = schema.parse(await readJson(req));
  const username = normalizeUsername(body.username);
  // Limites em camadas: global (protege o servidor, pois o hash de senha é pesado), por IP (varredura de contas),
  // por IP + conta e por conta (independente do IP: impede adivinhar a senha de uma conta mesmo trocando de endereço).
  await rateLimit("login:global", 600, 60_000);
  await rateLimit(`login:ip:${ip}`, 20, 10 * 60_000);
  await rateLimit(`login:${ip}:${username}`, 8, 15 * 60_000);
  await rateLimit(`login:user:${username}`, 60, 15 * 60_000);

  const user = await db.user.findUnique({ where: { username } });
  const ok = await verifyPasswordAsync(body.password, user?.passwordHash ?? DUMMY_HASH) && !!user?.active;
  if (!ok || !user) throw new HttpError(401, "Usuário ou senha inválidos.");

  await resetRateLimit(`login:${ip}:${username}`);
  await resetRateLimit(`login:user:${username}`);
  await db.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date(),  },
  });
  await startSession(user);
  return { user: toPublicUser(user) };
});
