import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureSteps } from "@/modules/atualizacao/lib/content";
import { route } from "@/lib/http";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  await requireStaff();
  if ((await db.step.count()) === 0) await ensureSteps();
  return db.step.findMany({ orderBy: { position: "asc" } });
});
