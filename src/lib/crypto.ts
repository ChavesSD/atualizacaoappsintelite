import crypto from "node:crypto";
import { promisify } from "node:util";

// ── senhas ──
// Formato: scrypt (salt aleatório por senha, comparação em tempo constante).
export function hashPassword(pw: string): string {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(pw, salt, 64);
  return `scrypt$${salt.toString("hex")}$${h.toString("hex")}`;
}

export function verifyPassword(pw: string, stored: string): boolean {
  const [alg, saltHex, hashHex] = stored.split("$");
  if (alg !== "scrypt" || !saltHex || !hashHex) return false;
  const h = crypto.scryptSync(pw, Buffer.from(saltHex, "hex"), 64);
  const expected = Buffer.from(hashHex, "hex");
  return expected.length === h.length && crypto.timingSafeEqual(h, expected);
}

const scryptAsync = promisify(crypto.scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

/** Versões assíncronas: o scrypt roda fora da thread principal e não trava o servidor durante um pico de logins. */
export async function hashPasswordAsync(pw: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const h = await scryptAsync(pw, salt, 64);
  return `scrypt$${salt.toString("hex")}$${h.toString("hex")}`;
}

export async function verifyPasswordAsync(pw: string, stored: string): Promise<boolean> {
  const [alg, saltHex, hashHex] = stored.split("$");
  if (alg !== "scrypt" || !saltHex || !hashHex) return false;
  const h = await scryptAsync(pw, Buffer.from(saltHex, "hex"), 64);
  const expected = Buffer.from(hashHex, "hex");
  return expected.length === h.length && crypto.timingSafeEqual(h, expected);
}

/** Hash fictício para igualar o tempo de resposta quando o usuário não existe (evita enumerar contas pelo tempo). */
export const DUMMY_HASH = "scrypt$00000000000000000000000000000000$" + "00".repeat(64);

/** Regras mínimas de senha, iguais em todos os módulos. */
export function passwordProblem(pw: string, role: "ADMIN" | "SUPERVISOR" | "EMPLOYEE" = "EMPLOYEE"): string | null {
  const min = role === "EMPLOYEE" ? 8 : 10; // contas com acesso ao painel exigem senha mais longa
  if (pw.length < min) return `A senha deve ter pelo menos ${min} caracteres.`;
  if (pw.length > 200) return "A senha é longa demais.";
  if (/^(.)\1+$/.test(pw)) return "Escolha uma senha menos previsível.";
  return null;
}
