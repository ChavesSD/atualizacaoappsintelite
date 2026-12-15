import { z } from "zod";
import { SECTORS } from "@/lib/users";

import { FEEDBACK_TYPES, MAX_ATTACHMENT_BYTES, MAX_CONTENT } from "./constants";

export * from "./constants";

/** Aceita boolean ou o texto que o FormData envia ("true", "on", "1"). */
const bool = z
  .union([z.boolean(), z.enum(["true", "false", "on", "off", "1", "0"], { message: "Valor inválido." })])
  .transform((v) => (typeof v === "boolean" ? v : v === "true" || v === "on" || v === "1"));

/** Campos de texto do envio de feedback (o anexo, quando houver, vai à parte no mesmo FormData). */
export const sendFeedbackSchema = z.object({
  receiverId: z.string().trim().min(1, "Escolha quem vai receber.").max(64),
  content: z.string().trim().min(1, "Escreva o feedback.").max(MAX_CONTENT, `Use no máximo ${MAX_CONTENT} caracteres.`),
  rating: z.coerce.number().int("A nota deve ser um número inteiro.").min(1, "A nota vai de 1 a 5.").max(5, "A nota vai de 1 a 5."),
  type: z.enum(FEEDBACK_TYPES, { message: "Tipo inválido." }).default("NEUTRAL"),
  // Sem informar, o envio é anônimo (padrão do modelo e escolha mais protetora).
  anonymous: bool.default(true),
});
export type SendFeedbackInput = z.infer<typeof sendFeedbackSchema>;

const skillNote = z.number().int("Use números inteiros.").min(0, "A nota vai de 0 a 5.").max(5, "A nota vai de 0 a 5.");

export const memberPatchSchema = z
  .object({
    skills: z.object({ atendimento: skillNote, proatividade: skillNote, tratamento: skillNote, agilidade: skillNote, dificuldade: skillNote }).partial().optional(),
    resolutionRate: z.number().int("Use números inteiros.").min(0, "A taxa vai de 0 a 100.").max(100, "A taxa vai de 0 a 100.").optional(),
  })
  .refine((v) => v.skills !== undefined || v.resolutionRate !== undefined, "Informe skills ou taxa de resolução.");
export type MemberPatch = z.infer<typeof memberPatchSchema>;

export const sectorFilterSchema = z.enum(["TODOS", ...(SECTORS as [string, ...string[]])], { message: "Setor inválido." }).default("TODOS");
