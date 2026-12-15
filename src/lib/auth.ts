import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { Role, User } from "@prisma/client";
import { db } from "./db";
import { forbidden, unauthorized } from "./http";

const secret = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET ausente ou curto (mínimo 32 caracteres).");
  return s;
};

export { hashPassword, verifyPassword } from "./crypto";

// ── cookie assinado (HMAC-SHA256) ──
const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");
function sign(payload: object, ttlSec: number): string {
  const body = b64(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSec }));
  const sig = b64(crypto.createHmac("sha256", secret()).update(body).digest());
  return `${body}.${sig}`;
}
function verify<T>(token: string | undefined): (T & { exp: number }) | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = crypto.createHmac("sha256", secret()).update(body).digest();
  const got = Buffer.from(sig, "base64url");
  if (got.length !== expected.length || !crypto.timingSafeEqual(got, expected)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as T & { exp: number };
    return p.exp > Date.now() / 1000 ? p : null;
  } catch {
    return null;
  }
}

const CLIENT_COOKIE = "ci_client"; // cliente do tutorial de atualização (anônimo)
const SESSION_COOKIE = "sh_session"; // equipe Intelite (todos os módulos autenticados)
const SESSION_TTL = 60 * 60 * 12;
const CLIENT_TTL = 60 * 60 * 24 * 60;

const opts = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  // Cookie "secure" só trafega em HTTPS. Em rede interna sem HTTPS, defina COOKIE_SECURE=false.
  secure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : process.env.NODE_ENV === "production",
  path: "/",
  maxAge,
});

// ── cliente do tutorial ──
export async function setSubmissionCookie(id: string) {
  (await cookies()).set(CLIENT_COOKIE, sign({ s: id }, CLIENT_TTL), opts(CLIENT_TTL));
}
export async function clearSubmissionCookie() {
  (await cookies()).delete(CLIENT_COOKIE);
}
export async function getSubmissionId(): Promise<string | null> {
  const p = verify<{ s: string }>((await cookies()).get(CLIENT_COOKIE)?.value);
  return p?.s ?? null;
}

// ── equipe ──
export async function startSession(user: Pick<User, "id" | "tokenVersion">) {
  (await cookies()).set(SESSION_COOKIE, sign({ u: user.id, v: user.tokenVersion }, SESSION_TTL), opts(SESSION_TTL));
}
export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Usuário da sessão atual, ou null. Sessões de contas desativadas ou com senha trocada deixam de valer na hora. */
export async function getUser(): Promise<User | null> {
  const p = verify<{ u: string; v: number }>((await cookies()).get(SESSION_COOKIE)?.value);
  if (!p) return null;
  const user = await db.user.findUnique({ where: { id: p.u } });
  return user?.active && user.tokenVersion === p.v ? user : null;
}

/** Exige sessão (401) e, se informados, um dos papéis (403). Senha provisória pendente bloqueia tudo, menos a troca de senha. */
export async function requireUser(...roles: Role[]): Promise<User> {
  const u = await requireUserPending();
  if (u.mustChangePassword) throw forbidden("Troque a senha provisória em “Minha conta” para continuar.");
  if (roles.length && !roles.includes(u.role)) throw forbidden();
  return u;
}

/** Só exige sessão: usado nas rotas que a pessoa precisa alcançar mesmo com a senha provisória (me, senha, sair). */
export async function requireUserPending(): Promise<User> {
  const u = await getUser();
  if (!u) throw unauthorized();
  return u;
}

/** Equipe (administrador ou supervisor): painel administrativo e módulos de gestão. */
export const requireStaff = () => requireUser("ADMIN", "SUPERVISOR");

export const isStaff = (u: Pick<User, "role">) => u.role === "ADMIN" || u.role === "SUPERVISOR";
