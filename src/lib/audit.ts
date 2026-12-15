import type { Prisma, User } from "@prisma/client";
import { db } from "./db";

/** Registra uma ação administrativa. Nunca derruba a operação principal: falha de log só vai para o console. */
export async function audit(actor: Pick<User, "id" | "name"> | null, action: string, target?: string, meta?: Prisma.InputJsonValue) {
  try {
    await db.auditLog.create({
      data: { actorId: actor?.id ?? null, actorName: actor?.name ?? "sistema", action, target: target ?? null, meta: meta ?? undefined },
    });
  } catch (e) {
    console.error("[audit] não foi possível registrar", action, e);
  }
}
