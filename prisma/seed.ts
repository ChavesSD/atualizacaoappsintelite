import { PrismaClient } from "@prisma/client";
import { ensureSteps } from "../src/modules/atualizacao/lib/content";
import { hashPassword, passwordProblem } from "../src/lib/crypto";

const db = new PrismaClient();

async function main() {
  await ensureSteps();

  const username = (process.env.ADMIN_EMAIL ?? "admin@intelite.local").toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "trocar-esta-senha-123";
  const isLocalDb = /@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "");
  const hasAdmin = (await db.user.count({ where: { role: "ADMIN" } })) > 0;
  if (!hasAdmin && !process.env.ADMIN_PASSWORD && !isLocalDb) {
    throw new Error("Defina ADMIN_EMAIL e ADMIN_PASSWORD antes do primeiro deploy: não crio o administrador com a senha padrão em um banco que não é local.");
  }
  if (!(await db.user.findUnique({ where: { username } })) && !hasAdmin) {
    const problem = process.env.ADMIN_PASSWORD ? passwordProblem(password, "ADMIN") : null;
    if (problem) throw new Error(`ADMIN_PASSWORD recusada: ${problem}`);
    await db.user.create({ data: { username, name: "Administrador", passwordHash: hashPassword(password), role: "ADMIN", sector: "SUPORTE" } });
    console.log(`Admin criado: ${username} / ${process.env.ADMIN_PASSWORD ? "(senha de ADMIN_PASSWORD)" : "(senha padrão de desenvolvimento, veja o README)"} — troque em produção.`);
  }
}
main().finally(() => db.$disconnect());
