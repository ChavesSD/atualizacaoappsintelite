import type { Role, Sector, User } from "@prisma/client";

export const ROLE_LABEL: Record<Role, string> = { ADMIN: "Administrador", SUPERVISOR: "Supervisor", EMPLOYEE: "Colaborador" };
export const SECTOR_LABEL: Record<Sector, string> = { SUPORTE: "Suporte", COMERCIAL: "Comercial", RH: "RH", GERAL: "Geral" };
export const ROLES = Object.keys(ROLE_LABEL) as Role[];
export const SECTORS = Object.keys(SECTOR_LABEL) as Sector[];

/** Campos de usuário que podem ir para o navegador (nunca o hash da senha nem a versão do token). */
export const PUBLIC_USER = {
  id: true,
  username: true,
  name: true,
  role: true,
  sector: true,
  avatarKey: true,
  active: true,
  mustChangePassword: true,
  lastLoginAt: true,
  createdAt: true,
} as const;

export type PublicUser = Pick<User, keyof typeof PUBLIC_USER>;

export const toPublicUser = (u: User): PublicUser => ({
  id: u.id,
  username: u.username,
  name: u.name,
  role: u.role,
  sector: u.sector,
  avatarKey: u.avatarKey,
  active: u.active,
  mustChangePassword: u.mustChangePassword,
  lastLoginAt: u.lastLoginAt,
  createdAt: u.createdAt,
});

/** Login em minúsculas e sem espaços nas pontas: "Maria@Intelite.com " = "maria@intelite.com". */
export const normalizeUsername = (v: string) => v.trim().toLowerCase();

/** O que cada papel pode gerenciar na lista de usuários. */
export function canManage(actor: Pick<User, "role">, target: Pick<User, "role">): boolean {
  if (actor.role === "ADMIN") return true;
  return actor.role === "SUPERVISOR" && target.role === "EMPLOYEE";
}
