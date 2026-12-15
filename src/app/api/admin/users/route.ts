import { z } from "zod";
import { requireStaff, startSession } from "@/lib/auth";
import { hashPasswordAsync, passwordProblem } from "@/lib/crypto";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { storage } from "@/lib/storage";
import { badRequest, conflict, forbidden, notFound, readJson, route } from "@/lib/http";
import { canManage, normalizeUsername, PUBLIC_USER, ROLES, SECTORS } from "@/lib/users";

export const dynamic = "force-dynamic";

const select = PUBLIC_USER;

export const GET = route(async () => {
  await requireStaff();
  return db.user.findMany({ orderBy: [{ role: "asc" }, { name: "asc" }], select });
});

const create = z.object({
  name: z.string().trim().min(2).max(120),
  username: z.string().trim().min(3).max(120),
  password: z.string().max(200),
  role: z.enum(ROLES as [string, ...string[]]).default("EMPLOYEE"),
  sector: z.enum(SECTORS as [string, ...string[]]).default("GERAL"),
});

/** Cria conta. Supervisor só cria colaboradores; administrador cria qualquer papel. */
export const POST = route(async (req) => {
  const me = await requireStaff();
  const b = create.parse(await readJson(req));
  const role = b.role as "ADMIN" | "SUPERVISOR" | "EMPLOYEE";
  if (!canManage(me, { role })) throw forbidden("Seu perfil só pode criar colaboradores.");
  const problem = passwordProblem(b.password, role);
  if (problem) throw badRequest(problem);
  const username = normalizeUsername(b.username);
  if (await db.user.findUnique({ where: { username } })) throw conflict("Já existe um usuário com este login.");
  const u = await db.user.create({
    data: { name: b.name, username, passwordHash: await hashPasswordAsync(b.password), mustChangePassword: true, role, sector: b.sector as "SUPORTE" | "COMERCIAL" | "RH" | "GERAL" },
    select,
  });
  await audit(me, "user.create", u.id, { username, role });
  return u;
});

const patch = z.object({
  id: z.string(),
  name: z.string().trim().min(2).max(120).optional(),
  active: z.boolean().optional(),
  role: z.enum(ROLES as [string, ...string[]]).optional(),
  sector: z.enum(SECTORS as [string, ...string[]]).optional(),
  password: z.string().max(200).optional(),
});

export const PATCH = route(async (req) => {
  const me = await requireStaff();
  const b = patch.parse(await readJson(req));
  const target = await db.user.findUnique({ where: { id: b.id } });
  if (!target) throw notFound("Usuário não encontrado.");
  if (!canManage(me, target)) throw forbidden("Você não pode alterar este usuário.");

  const data: Record<string, unknown> = {};
  if (b.name) data.name = b.name;
  if (b.sector) data.sector = b.sector;
  if (b.role && b.role !== target.role) {
    if (me.role !== "ADMIN") throw forbidden("Só o administrador altera papéis.");
    if (target.id === me.id) throw badRequest("Você não pode alterar o seu próprio papel.");
    data.role = b.role;
    if (target.role === "EMPLOYEE" && !b.password) { data.mustChangePassword = true; data.tokenVersion = { increment: 1 }; } // promovido: nova senha com a regra de staff
  }
  if (b.active !== undefined && b.active !== target.active) {
    if (target.id === me.id && !b.active) throw badRequest("Você não pode desativar o seu próprio usuário.");
    data.active = b.active;
    if (!b.active) data.tokenVersion = { increment: 1 };
  }
  if (b.password) {
    if (target.id === me.id) throw badRequest("Para trocar a sua senha use “Minha conta” (pede a senha atual).");
    const problem = passwordProblem(b.password, (data.role as "ADMIN" | "SUPERVISOR" | "EMPLOYEE" | undefined) ?? target.role);
    if (problem) throw badRequest(problem);
    data.passwordHash = await hashPasswordAsync(b.password);
    data.mustChangePassword = target.id !== me.id; // senha definida por outra pessoa é provisória
    data.tokenVersion = { increment: 1 };
  }
  // Nunca deixar o sistema sem administrador ativo. A contagem e a gravação ficam na mesma transação, sob um
  // bloqueio de aviso (advisory lock), para dois administradores não se desativarem ao mesmo tempo.
  const losesAdmin = target.role === "ADMIN" && (data.role !== undefined || data.active === false);
  const u = await db.$transaction(async (tx) => {
    if (losesAdmin) {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(7231001)`;
      if ((await tx.user.count({ where: { role: "ADMIN", active: true, id: { not: target.id } } })) === 0) {
        throw badRequest("Mantenha ao menos um administrador ativo.");
      }
    }
    return tx.user.update({ where: { id: target.id }, data, select });
  });
  await audit(me, "user.update", target.id, { campos: Object.keys(data).filter((k) => k !== "tokenVersion") });
  // Trocou a própria senha por aqui: a sessão antiga caiu (tokenVersion), então abre uma nova para não deslogar.
  if (target.id === me.id && data.tokenVersion) {
    const fresh = await db.user.findUnique({ where: { id: me.id }, select: { id: true, tokenVersion: true } });
    if (fresh) await startSession(fresh);
  }
  return u;
});

export const DELETE = route(async (req) => {
  const me = await requireStaff();
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const target = await db.user.findUnique({ where: { id } });
  if (!target) throw notFound("Usuário não encontrado.");
  if (target.id === me.id) throw badRequest("Você não pode remover o seu próprio usuário.");
  if (!canManage(me, target)) throw forbidden("Você não pode remover este usuário.");
  // Arquivos que a conta deixaria órfãos no storage: foto de perfil e anexos dos feedbacks recebidos.
  const anexos = await db.feedback.findMany({ where: { receiverId: id, attachmentKey: { not: null } }, select: { attachmentKey: true } });
  await db.$transaction(async (tx) => {
    if (target.role === "ADMIN") {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(7231001)`;
      if ((await tx.user.count({ where: { role: "ADMIN", active: true, id: { not: id } } })) === 0) throw badRequest("Mantenha ao menos um administrador ativo.");
    }
    await tx.user.delete({ where: { id } });
  });
  const chaves = [target.avatarKey, ...anexos.map((a) => a.attachmentKey)].filter((k): k is string => !!k);
  await Promise.allSettled(chaves.map((k) => storage().remove(k)));
  await audit(me, "user.delete", id, { username: target.username });
  return { ok: true };
});
