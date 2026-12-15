// Constantes sem dependências (seguras para o navegador: nada de zod nem banco).
export const FEEDBACK_TYPES = ["POSITIVE", "NEGATIVE", "NEUTRAL"] as const;
export type FeedbackKind = (typeof FEEDBACK_TYPES)[number];

export const SKILL_KEYS = ["atendimento", "proatividade", "tratamento", "agilidade", "dificuldade"] as const;
export type SkillKey = (typeof SKILL_KEYS)[number];
export type Skills = Record<SkillKey, number>;

export const SKILL_LABEL: Record<SkillKey, string> = {
  atendimento: "Atendimento",
  proatividade: "Proatividade",
  tratamento: "Tratamento",
  agilidade: "Agilidade",
  dificuldade: "Dificuldade",
};

export const TYPE_LABEL: Record<FeedbackKind, string> = { POSITIVE: "Positivo", NEUTRAL: "Neutro", NEGATIVE: "Negativo" };

export const MAX_CONTENT = 4000;
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
