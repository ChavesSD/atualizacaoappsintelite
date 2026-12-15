import type { Role, Sector } from "@prisma/client";
import { SKILL_KEYS, type FeedbackKind, type Skills } from "./constants";
import type { MemberPatch } from "./schemas";

/** Regras puras de permissão, anonimato e formato das respostas (sem banco: testáveis isoladamente). */

export type Actor = { id: string; role: Role };

export const isStaffRole = (role: Role) => role === "ADMIN" || role === "SUPERVISOR";

export const avatarUrl = (userId: string, key: string | null | undefined) =>
  key ? `/api/feedback/avatar/${encodeURIComponent(userId)}?v=${encodeURIComponent(key.split("/").pop() ?? "")}` : null;

export const attachmentUrl = (feedbackId: string, key: string | null | undefined) =>
  key ? `/api/feedback/attachments/${encodeURIComponent(feedbackId)}` : null;

/** Colaborador só lista os próprios feedbacks; a equipe lista os de qualquer pessoa. */
export const canListFor = (actor: Actor, ownerId: string) => actor.id === ownerId || isStaffRole(actor.role);

/** Quem pode ver o anexo e excluir: remetente, destinatário e equipe. */
export function canAccessFeedback(actor: Actor, fb: { senderId: string | null; receiverId: string }) {
  return isStaffRole(actor.role) || fb.senderId === actor.id || fb.receiverId === actor.id;
}
export const canDeleteFeedback = canAccessFeedback;

/**
 * Quando a equipe consulta os ENVIADOS de outra pessoa, os anônimos ficam de fora:
 * listá-los revelaria quem os escreveu (o sistema original expunha; aqui o anonimato vale também para a equipe).
 */
export const hidesAnonymousInSent = (viewer: Actor, ownerId: string) => viewer.id !== ownerId;

/** Pode editar skills/taxa: administrador (qualquer conta) ou supervisor (apenas colaboradores). */
export function canEditPerformance(actor: Actor, target: { role: Role }) {
  if (actor.role === "ADMIN") return true;
  return actor.role === "SUPERVISOR" && target.role === "EMPLOYEE";
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Lê o JSON do banco (pode estar vazio ou com lixo) e devolve as cinco notas como inteiros de 0 a 5. */
export function normalizeSkills(value: unknown): Skills {
  const src = value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  const out = {} as Skills;
  for (const k of SKILL_KEYS) {
    const n = Number(src[k]);
    out[k] = Number.isFinite(n) ? clamp(Math.round(n), 0, 5) : 0;
  }
  return out;
}

export function applyPerformancePatch(
  current: { skills: unknown; resolutionRate: number },
  patch: MemberPatch,
): { skills: Skills; resolutionRate: number } {
  return {
    skills: { ...normalizeSkills(current.skills), ...(patch.skills ?? {}) },
    resolutionRate: patch.resolutionRate ?? current.resolutionRate,
  };
}

export type PersonRef = { id: string; name: string; avatarUrl: string | null };

export type FeedbackItem = {
  id: string;
  content: string;
  rating: number;
  type: FeedbackKind;
  anonymous: boolean;
  createdAt: string;
  receiverSector: Sector;
  attachmentUrl: string | null;
  /** Remetente: null quando anônimo (sempre, inclusive para a equipe). */
  sender: PersonRef | null;
  receiver: (PersonRef & { sector: Sector }) | null;
};

type RowUser = { id: string; name: string; avatarKey: string | null };
export type FeedbackRow = {
  id: string;
  content: string;
  rating: number;
  type: FeedbackKind;
  anonymous: boolean;
  createdAt: Date;
  receiverSector: Sector;
  attachmentKey: string | null;
  sender?: RowUser | null;
  receiver?: (RowUser & { sector: Sector }) | null;
};

const person = (u: RowUser): PersonRef => ({ id: u.id, name: u.name, avatarUrl: avatarUrl(u.id, u.avatarKey) });

/** Item da lista de RECEBIDOS: o remetente só aparece se o feedback não for anônimo. Nunca inclui senderId. */
export function toReceivedItem(fb: FeedbackRow): FeedbackItem {
  return {
    id: fb.id,
    content: fb.content,
    rating: fb.rating,
    type: fb.type,
    anonymous: fb.anonymous,
    createdAt: fb.createdAt.toISOString(),
    receiverSector: fb.receiverSector,
    attachmentUrl: attachmentUrl(fb.id, fb.attachmentKey),
    sender: !fb.anonymous && fb.sender ? person(fb.sender) : null,
    receiver: null,
  };
}

/** Item da lista de ENVIADOS: mostra o destinatário; o remetente é a própria pessoa e não é repetido. */
export function toSentItem(fb: FeedbackRow): FeedbackItem {
  return {
    ...toReceivedItem(fb),
    sender: null,
    receiver: fb.receiver ? { ...person(fb.receiver), sector: fb.receiver.sector } : null,
  };
}
