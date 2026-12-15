import { describe, expect, it } from "vitest";
import { DUMMY_HASH, hashPassword, passwordProblem, verifyPassword } from "@/lib/crypto";
import { canManage, normalizeUsername, toPublicUser } from "@/lib/users";
import { safeNext } from "@/lib/safe-next";
import { parseRange } from "@/lib/range";
import type { User } from "@prisma/client";

describe("senhas", () => {
  it("scrypt: aceita a senha certa e recusa a errada", () => {
    const h = hashPassword("uma-senha-boa-123");
    expect(h.startsWith("scrypt$")).toBe(true);
    expect(verifyPassword("uma-senha-boa-123", h)).toBe(true);
    expect(verifyPassword("outra", h)).toBe(false);
  });
  it("hash fictício nunca confere e hash malformado é recusado", () => {
    expect(verifyPassword("x", DUMMY_HASH)).toBe(false);
    expect(verifyPassword("x", "lixo")).toBe(false);
    expect(verifyPassword("x", "$2a$10$curto")).toBe(false);
  });
  it("regras mínimas", () => {
    expect(passwordProblem("curta")).toMatch(/pelo menos 8/);
    expect(passwordProblem("aaaaaaaaaa")).toMatch(/previsível/);
    expect(passwordProblem("senha-razoavel-9")).toBeNull();
  });
});

describe("usuários", () => {
  const u = (role: User["role"]) => ({ role }) as Pick<User, "role">;
  it("normaliza o login", () => expect(normalizeUsername("  Maria@Intelite.com ")).toBe("maria@intelite.com"));
  it("quem gerencia quem", () => {
    expect(canManage(u("ADMIN"), u("ADMIN"))).toBe(true);
    expect(canManage(u("SUPERVISOR"), u("EMPLOYEE"))).toBe(true);
    expect(canManage(u("SUPERVISOR"), u("SUPERVISOR"))).toBe(false);
    expect(canManage(u("SUPERVISOR"), u("ADMIN"))).toBe(false);
    expect(canManage(u("EMPLOYEE"), u("EMPLOYEE"))).toBe(false);
  });
  it("nunca expõe hash nem versão do token", () => {
    const pub = toPublicUser({ id: "1", username: "a", name: "A", passwordHash: "segredo", tokenVersion: 3, role: "ADMIN", sector: "GERAL", avatarKey: null, skills: {}, resolutionRate: 0, active: true, lastLoginAt: null, createdAt: new Date(), updatedAt: new Date() } as User);
    expect(JSON.stringify(pub)).not.toMatch(/segredo|tokenVersion|passwordHash/);
  });
});

describe("redirecionamento pós-login", () => {
  it("só aceita caminhos internos", () => {
    expect(safeNext("/feedback")).toBe("/feedback");
    expect(safeNext("/admin/atualizacao?status=ENVIADO")).toBe("/admin/atualizacao?status=ENVIADO");
    for (const ruim of ["//evil.com", "https://evil.com", "javascript:alert(1)", "/" + String.fromCharCode(92) + "evil.com", undefined, ""]) expect(safeNext(ruim as string)).toBe("/");
  });
});

describe("Range (compartilhado)", () => {
  it("interpreta intervalos", () => {
    expect(parseRange("bytes=0-3", 100)).toEqual({ start: 0, end: 3 });
    expect(parseRange("bytes=-10", 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange("bytes=500-", 100)).toBe("invalid");
    expect(parseRange(null, 100)).toBeNull();
  });
});
