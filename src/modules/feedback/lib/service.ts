import crypto from "node:crypto";
import type { Prisma, Role, Sector, User } from "@prisma/client";
import { db } from "@/lib/db";
import { storage } from "@/lib/storage";
import { sniffImage, stripMetadata } from "@/lib/upload";
import { PUBLIC_USER } from "@/lib/users";
import { badRequest, notFound } from "@/lib/http";
import {
  applyPerformancePatch,
  avatarUrl,
  canDeleteFeedback,
  hidesAnonymousInSent,
  normalizeSkills,
  toReceivedItem,
  toSentItem,
  type Actor,
  type FeedbackItem,
  type FeedbackRow,
} from "./rules";
import { MAX_ATTACHMENT_BYTES, MAX_AVATAR_BYTES, type FeedbackKind, type MemberPatch, type SendFeedbackInput, type Skills } from "./schemas";
import { fillSectorStats, fillTypeStats, percent, roundAvg, type SectorStat, type TypeStat } from "./stats";

/** Acesso a dados do módulo Feedback (Prisma + storage). As regras puras ficam em rules.ts. */

const LIST_LIMIT = 300;

const personSelect = { id: true, name: true, avatarKey: true } as const;
const listSelect = {
  id: true,
  content: true,
  rating: true,
  type: true,
  anonymous: true,
  createdAt: true,
  receiverSector: true,
  attachmentKey: true,
  // o remetente é carregado, mas só chega ao cliente se o feedback não for anônimo (ver toReceivedItem)
  sender: { select: personSelect },
  receiver: { select: { ...personSelect, sector: true } },
} satisfies Prisma.FeedbackSelect;

// ── destinatários / equipe ──
export type MemberDto = {
  id: string;
  name: string;
  sector: Sector;
  role: Role;
  avatarUrl: string | null;
  skills: Skills;
  resolutionRate: number;
};

// PUBLIC_USER é a base: só id, nome, papel, setor e chave do avatar (nunca hash, tokenVersion, login).
const { id, name, role, sector, avatarKey } = PUBLIC_USER;
const memberSelect = { id, name, role, sector, avatarKey, skills: true, resolutionRate: true } as const;
type MemberRow = Prisma.UserGetPayload<{ select: typeof memberSelect }>;

export const toMember = (u: MemberRow): MemberDto => ({
  id: u.id,
  name: u.name,
  sector: u.sector,
  role: u.role,
  avatarUrl: avatarUrl(u.id, u.avatarKey),
  skills: normalizeSkills(u.skills),
  resolutionRate: u.resolutionRate,
});

export async function listMembers(): Promise<MemberDto[]> {
  const rows = await db.user.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: memberSelect });
  return rows.map(toMember);
}

export async function updatePerformance(target: Pick<User, "id" | "skills" | "resolutionRate">, patch: MemberPatch): Promise<MemberDto> {
  const next = applyPerformancePatch(target, patch);
  const u = await db.user.update({
    where: { id: target.id },
    data: { skills: next.skills, resolutionRate: next.resolutionRate },
    select: memberSelect,
  });
  return toMember(u);
}

// ── feedbacks ──
export async function listReceived(ownerId: string): Promise<FeedbackItem[]> {
  const rows = await db.feedback.findMany({ where: { receiverId: ownerId }, orderBy: { createdAt: "desc" }, take: LIST_LIMIT, select: listSelect });
  return rows.map((r) => toReceivedItem(r as FeedbackRow));
}

export async function listSent(viewer: Actor, ownerId: string): Promise<FeedbackItem[]> {
  const rows = await db.feedback.findMany({
    where: { senderId: ownerId, ...(hidesAnonymousInSent(viewer, ownerId) ? { anonymous: false } : {}) },
    orderBy: { createdAt: "desc" },
    take: LIST_LIMIT,
    select: listSelect,
  });
  return rows.map((r) => toSentItem(r as FeedbackRow));
}

export async function createFeedback(sender: Pick<User, "id">, input: SendFeedbackInput, file: File | null): Promise<{ id: string }> {
  if (input.receiverId === sender.id) throw badRequest("Não é possível enviar feedback para si mesmo.");
  const receiver = await db.user.findUnique({ where: { id: input.receiverId }, select: { id: true, sector: true, active: true } });
  if (!receiver || !receiver.active) throw notFound("Destinatário não encontrado.");

  let attachmentKey: string | null = null;
  if (file && file.size > 0) {
    if (file.size > MAX_ATTACHMENT_BYTES) throw badRequest("O anexo deve ter no máximo 5 MB.");
    const bytes = Buffer.from(await file.arrayBuffer());
    const kind = sniffImage(bytes);
    if (!kind || bytes.length > MAX_ATTACHMENT_BYTES) throw badRequest("O anexo precisa ser uma imagem JPEG, PNG ou WebP de até 5 MB.");
    attachmentKey = `feedback/${crypto.randomUUID()}.${kind.ext}`;
    await storage().put(attachmentKey, stripMetadata(bytes)); // sem EXIF/GPS: não revela o autor de um feedback anônimo
  }

  try {
    const fb = await db.feedback.create({
      data: {
        senderId: sender.id,
        receiverId: receiver.id,
        receiverSector: receiver.sector,
        content: input.content,
        rating: input.rating,
        type: input.type,
        anonymous: input.anonymous,
        attachmentKey,
      },
      select: { id: true },
    });
    return fb;
  } catch (e) {
    if (attachmentKey) await storage().remove(attachmentKey).catch(() => {});
    throw e;
  }
}

export async function deleteFeedback(id: string, actor: Actor) {
  const fb = await db.feedback.findUnique({ where: { id }, select: { id: true, senderId: true, receiverId: true, attachmentKey: true } });
  if (!fb) throw notFound("Feedback não encontrado.");
  if (!canDeleteFeedback(actor, fb)) return null;
  await db.feedback.delete({ where: { id } });
  if (fb.attachmentKey) await storage().remove(fb.attachmentKey).catch((e) => console.error("[feedback] anexo não removido", e));
  return fb;
}

// ── fotos de perfil ──
export async function saveAvatar(targetId: string, bytes: Buffer): Promise<string> {
  const kind = sniffImage(bytes);
  if (!kind || bytes.length > MAX_AVATAR_BYTES) throw badRequest("A foto precisa ser uma imagem JPEG, PNG ou WebP de até 2 MB.");
  const user = await db.user.findUnique({ where: { id: targetId }, select: { avatarKey: true } });
  if (!user) throw notFound("Usuário não encontrado.");
  // Chave nova a cada envio: o endereço muda e o navegador nunca mostra a foto antiga em cache.
  const key = `feedback/avatar/${crypto.randomUUID()}.${kind.ext}`;
  await storage().put(key, stripMetadata(bytes));
  await db.user.update({ where: { id: targetId }, data: { avatarKey: key } });
  if (user.avatarKey) await storage().remove(user.avatarKey).catch(() => {});
  return avatarUrl(targetId, key)!;
}

export async function removeAvatar(targetId: string) {
  const user = await db.user.findUnique({ where: { id: targetId }, select: { avatarKey: true } });
  if (!user) throw notFound("Usuário não encontrado.");
  if (!user.avatarKey) return;
  await db.user.update({ where: { id: targetId }, data: { avatarKey: null } });
  await storage().remove(user.avatarKey).catch(() => {});
}

// ── estatísticas do painel ──
export type TopPerson = {
  id: string;
  name: string;
  sector: Sector;
  avatarUrl: string | null;
  skills: Skills;
  resolutionRate: number;
  averageRating: number;
  count: number;
};

export type DashboardStats = {
  sector: Sector | "TODOS";
  summary: { total: number; average: number; positivePct: number };
  topEmployees: TopPerson[];
  topSupervisors: TopPerson[];
  sectorStats: SectorStat[];
  typeStats: TypeStat[];
};

async function topByRole(role: Role, sector: Sector | "TODOS"): Promise<TopPerson[]> {
  const groups = await db.feedback.groupBy({
    by: ["receiverId"],
    where: { receiver: { role, active: true }, ...(sector !== "TODOS" ? { receiverSector: sector } : {}) }, // mesma base dos totais: setor do destinatário no envio
    _avg: { rating: true },
    _count: { receiverId: true },
    orderBy: [{ _avg: { rating: "desc" } }, { _count: { receiverId: "desc" } }],
    take: 3,
  });
  if (!groups.length) return [];
  const users = await db.user.findMany({ where: { id: { in: groups.map((g) => g.receiverId) } }, select: memberSelect });
  const by = new Map(users.map((u) => [u.id, u]));
  return groups.flatMap((g) => {
    const u = by.get(g.receiverId);
    if (!u) return [];
    const m = toMember(u);
    return [{ id: m.id, name: m.name, sector: m.sector, avatarUrl: m.avatarUrl, skills: m.skills, resolutionRate: m.resolutionRate, averageRating: roundAvg(g._avg.rating), count: g._count.receiverId }];
  });
}

export async function dashboardStats(sector: Sector | "TODOS"): Promise<DashboardStats> {
  const bySector = sector !== "TODOS" ? { receiverSector: sector } : {};
  const [topEmployees, topSupervisors, sectorGroups, typeGroups, agg] = await Promise.all([
    topByRole("EMPLOYEE", sector),
    topByRole("SUPERVISOR", sector),
    // por setor: sempre todos os setores, como no sistema original
    db.feedback.groupBy({ by: ["receiverSector"], _count: { _all: true }, _avg: { rating: true } }),
    db.feedback.groupBy({ by: ["type"], where: bySector, _count: { _all: true } }),
    db.feedback.aggregate({ where: bySector, _count: { _all: true }, _avg: { rating: true } }),
  ]);
  const typeStats = fillTypeStats(typeGroups.map((g) => ({ type: g.type as FeedbackKind, count: g._count._all })));
  const total = agg._count._all;
  return {
    sector,
    summary: { total, average: roundAvg(agg._avg.rating), positivePct: percent(typeStats.find((t) => t.type === "POSITIVE")?.count ?? 0, total) },
    topEmployees,
    topSupervisors,
    sectorStats: fillSectorStats(sectorGroups.map((g) => ({ sector: g.receiverSector, count: g._count._all, avg: g._avg.rating }))),
    typeStats,
  };
}
