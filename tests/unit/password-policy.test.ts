import { describe, expect, it } from "vitest";
import { hashPasswordAsync, verifyPasswordAsync } from "@/lib/crypto";

describe("senhas (versão assíncrona)", () => {
  it("gera e confere o hash scrypt", async () => {
    const h = await hashPasswordAsync("uma-senha-boa-123");
    expect(h.startsWith("scrypt$")).toBe(true);
    expect(await verifyPasswordAsync("uma-senha-boa-123", h)).toBe(true);
    expect(await verifyPasswordAsync("outra-senha", h)).toBe(false);
  });
  it("rejeita formato desconhecido sem lançar erro", async () => {
    expect(await verifyPasswordAsync("x", "lixo")).toBe(false);
  });
});
