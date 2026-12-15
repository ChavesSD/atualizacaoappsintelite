import type { Sector } from "@prisma/client";
import { SECTORS } from "@/lib/users";
import { FEEDBACK_TYPES, type FeedbackKind } from "./constants";

/** Funções puras das estatísticas do painel (a consulta ao banco fica em service.ts). */

export const roundAvg = (v: number | null | undefined) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v * 10) / 10 : 0);

export type TypeStat = { type: FeedbackKind; count: number };
export type SectorStat = { sector: Sector; count: number; averageRating: number };

/** Garante os três tipos na resposta (zero quando não houver), sempre na mesma ordem. */
export function fillTypeStats(rows: { type: FeedbackKind; count: number }[]): TypeStat[] {
  const by = new Map(rows.map((r) => [r.type, r.count]));
  return FEEDBACK_TYPES.map((type) => ({ type, count: by.get(type) ?? 0 }));
}

/** Garante os quatro setores (zero quando não houver), na ordem do enum. */
export function fillSectorStats(rows: { sector: Sector; count: number; avg: number | null }[]): SectorStat[] {
  const by = new Map(rows.map((r) => [r.sector, r]));
  return SECTORS.map((sector) => {
    const r = by.get(sector);
    return { sector, count: r?.count ?? 0, averageRating: roundAvg(r?.avg) };
  });
}

/** Percentual inteiro de `part` sobre `total` (0 quando não há total). */
export const percent = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0);
