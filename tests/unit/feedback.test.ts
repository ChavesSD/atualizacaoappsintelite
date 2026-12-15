import { describe, expect, it } from "vitest";
import {
  applyPerformancePatch,
  avatarUrl,
  canAccessFeedback,
  canEditPerformance,
  canListFor,
  hidesAnonymousInSent,
  normalizeSkills,
  toReceivedItem,
  toSentItem,
  type FeedbackRow,
} from "@/modules/feedback/lib/rules";
import { memberPatchSchema, sectorFilterSchema, sendFeedbackSchema } from "@/modules/feedback/lib/schemas";
import { fillSectorStats, fillTypeStats, percent, roundAvg } from "@/modules/feedback/lib/stats";

const employee = { id: "u1", role: "EMPLOYEE" as const };
const supervisor = { id: "s1", role: "SUPERVISOR" as const };
const admin = { id: "a1", role: "ADMIN" as const };

describe("validação do envio", () => {
  const ok = { receiverId: "x", content: "  Ótimo trabalho  ", rating: "5", type: "POSITIVE", anonymous: "false" };
  it("aceita e normaliza (texto aparado, nota numérica, booleano de formulário)", () => {
    const r = sendFeedbackSchema.parse(ok);
    expect(r).toMatchObject({ content: "Ótimo trabalho", rating: 5, type: "POSITIVE", anonymous: false });
  });
  it("padrões: tipo neutro e anônimo", () => {
    const r = sendFeedbackSchema.parse({ receiverId: "x", content: "a", rating: 3 });
    expect(r.type).toBe("NEUTRAL");
    expect(r.anonymous).toBe(true);
  });
  it.each([
    [{ ...ok, rating: "0" }],
    [{ ...ok, rating: "6" }],
    [{ ...ok, rating: "2.5" }],
    [{ ...ok, rating: "abc" }],
    [{ ...ok, content: "   " }],
    [{ ...ok, content: "a".repeat(4001) }],
    [{ ...ok, type: "RUIM" }],
    [{ ...ok, receiverId: "" }],
    [{ ...ok, anonymous: "talvez" }],
  ])("rejeita %j", (bad) => {
    expect(sendFeedbackSchema.safeParse(bad).success).toBe(false);
  });
  it("aceita exatamente 4000 caracteres", () => {
    expect(sendFeedbackSchema.safeParse({ ...ok, content: "a".repeat(4000) }).success).toBe(true);
  });
});

describe("permissões", () => {
  it("colaborador lista só os próprios; equipe lista qualquer um", () => {
    expect(canListFor(employee, "u1")).toBe(true);
    expect(canListFor(employee, "outro")).toBe(false);
    expect(canListFor(supervisor, "outro")).toBe(true);
    expect(canListFor(admin, "outro")).toBe(true);
  });
  it("anexo/exclusão: remetente, destinatário e equipe", () => {
    const fb = { senderId: "u1", receiverId: "u2" };
    expect(canAccessFeedback({ id: "u1", role: "EMPLOYEE" }, fb)).toBe(true);
    expect(canAccessFeedback({ id: "u2", role: "EMPLOYEE" }, fb)).toBe(true);
    expect(canAccessFeedback({ id: "u3", role: "EMPLOYEE" }, fb)).toBe(false);
    expect(canAccessFeedback(supervisor, fb)).toBe(true);
    // remetente removido (null): só destinatário e equipe
    expect(canAccessFeedback({ id: "u1", role: "EMPLOYEE" }, { senderId: null, receiverId: "u2" })).toBe(false);
  });
  it("equipe vê enviados de outra pessoa sem os anônimos; a própria pessoa vê tudo", () => {
    expect(hidesAnonymousInSent(supervisor, "u1")).toBe(true);
    expect(hidesAnonymousInSent(employee, "u1")).toBe(false);
  });
  it("edição de desempenho: supervisor só colaboradores; administrador todos", () => {
    expect(canEditPerformance(supervisor, { role: "EMPLOYEE" })).toBe(true);
    expect(canEditPerformance(supervisor, { role: "SUPERVISOR" })).toBe(false);
    expect(canEditPerformance(supervisor, { role: "ADMIN" })).toBe(false);
    expect(canEditPerformance(admin, { role: "SUPERVISOR" })).toBe(true);
    expect(canEditPerformance(employee, { role: "EMPLOYEE" })).toBe(false);
  });
});

describe("anonimato", () => {
  const base: FeedbackRow = {
    id: "f1",
    content: "texto",
    rating: 4,
    type: "POSITIVE",
    anonymous: true,
    createdAt: new Date("2026-01-02T03:04:05Z"),
    receiverSector: "SUPORTE",
    attachmentKey: "feedback/abc.png",
    sender: { id: "u1", name: "Maria Remetente", avatarKey: "feedback/avatar/k.webp" },
    receiver: { id: "u2", name: "João", avatarKey: null, sector: "SUPORTE" },
  };
  it("anônimo: nenhum dado do remetente nos recebidos", () => {
    const item = toReceivedItem(base);
    expect(item.sender).toBeNull();
    const json = JSON.stringify(item);
    expect(json).not.toContain("Maria");
    expect(json).not.toContain("u1");
    expect(json).not.toContain("senderId");
  });
  it("não anônimo: mostra nome e foto do remetente", () => {
    const item = toReceivedItem({ ...base, anonymous: false });
    expect(item.sender).toEqual({ id: "u1", name: "Maria Remetente", avatarUrl: "/api/feedback/avatar/u1?v=k.webp" });
  });
  it("anexo vira rota autenticada, nunca a chave do storage", () => {
    const item = toReceivedItem(base);
    expect(item.attachmentUrl).toBe("/api/feedback/attachments/f1");
    expect(JSON.stringify(item)).not.toContain("feedback/abc.png");
    expect(toReceivedItem({ ...base, attachmentKey: null }).attachmentUrl).toBeNull();
  });
  it("enviados: mostra o destinatário e não repete o remetente", () => {
    const item = toSentItem(base);
    expect(item.sender).toBeNull();
    expect(item.receiver).toMatchObject({ id: "u2", name: "João", sector: "SUPORTE", avatarUrl: null });
  });
  it("foto: endereço usa o nome do arquivo como versão", () => {
    expect(avatarUrl("u1", null)).toBeNull();
    expect(avatarUrl("u1", "feedback/avatar/xyz.png")).toBe("/api/feedback/avatar/u1?v=xyz.png");
  });
});

describe("skills e taxa de resolução", () => {
  it("normaliza lixo do banco para inteiros de 0 a 5", () => {
    expect(normalizeSkills({ atendimento: 3.6, agilidade: 9, dificuldade: -2, proatividade: "x" })).toEqual({
      atendimento: 4, proatividade: 0, tratamento: 0, agilidade: 5, dificuldade: 0,
    });
    expect(normalizeSkills(null)).toEqual({ atendimento: 0, proatividade: 0, tratamento: 0, agilidade: 0, dificuldade: 0 });
    expect(normalizeSkills([1, 2])).toEqual(normalizeSkills({}));
  });
  it("PATCH parcial preserva o resto", () => {
    const next = applyPerformancePatch({ skills: { atendimento: 2, agilidade: 3 }, resolutionRate: 40 }, { skills: { agilidade: 5 } });
    expect(next).toEqual({ skills: { atendimento: 2, proatividade: 0, tratamento: 0, agilidade: 5, dificuldade: 0 }, resolutionRate: 40 });
    expect(applyPerformancePatch({ skills: {}, resolutionRate: 40 }, { resolutionRate: 90 }).resolutionRate).toBe(90);
  });
  it("valida limites do PATCH", () => {
    expect(memberPatchSchema.safeParse({ skills: { atendimento: 5 }, resolutionRate: 100 }).success).toBe(true);
    expect(memberPatchSchema.safeParse({ skills: { atendimento: 6 } }).success).toBe(false);
    expect(memberPatchSchema.safeParse({ skills: { atendimento: -1 } }).success).toBe(false);
    expect(memberPatchSchema.safeParse({ resolutionRate: 101 }).success).toBe(false);
    expect(memberPatchSchema.safeParse({ resolutionRate: 50.5 }).success).toBe(false);
    expect(memberPatchSchema.safeParse({}).success).toBe(false);
  });
});

describe("estatísticas", () => {
  it("completa tipos e setores ausentes com zero, em ordem fixa", () => {
    expect(fillTypeStats([{ type: "NEGATIVE", count: 2 }])).toEqual([
      { type: "POSITIVE", count: 0 }, { type: "NEGATIVE", count: 2 }, { type: "NEUTRAL", count: 0 },
    ]);
    const s = fillSectorStats([{ sector: "RH", count: 3, avg: 4.26 }]);
    expect(s.map((x) => x.sector)).toEqual(["SUPORTE", "COMERCIAL", "RH", "GERAL"]);
    expect(s.find((x) => x.sector === "RH")).toEqual({ sector: "RH", count: 3, averageRating: 4.3 });
    expect(s[0]).toEqual({ sector: "SUPORTE", count: 0, averageRating: 0 });
  });
  it("arredonda média e calcula percentual", () => {
    expect(roundAvg(4.04)).toBe(4);
    expect(roundAvg(null)).toBe(0);
    expect(percent(1, 3)).toBe(33);
    expect(percent(0, 0)).toBe(0);
  });
  it("filtro de setor", () => {
    expect(sectorFilterSchema.parse(undefined)).toBe("TODOS");
    expect(sectorFilterSchema.parse("RH")).toBe("RH");
    expect(sectorFilterSchema.safeParse("Suporte").success).toBe(false);
  });
});
