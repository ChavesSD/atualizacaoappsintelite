import type { Role, Sector } from "@prisma/client";

/** Tipos e utilitários do lado do navegador (sem zod, banco nem storage). */
export type { MemberDto, DashboardStats, TopPerson } from "./service";
export type { FeedbackItem, PersonRef } from "./rules";

export type Me = { id: string; name: string; role: Role; sector: Sector; avatarUrl: string | null };

export const dateTime = (iso: string) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
export const oneDecimal = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");

/**
 * Reduz a imagem no navegador (lado maior ≤ maxSide) e a recodifica em WebP (JPEG onde o WebP não for suportado).
 * Evita enviar fotos de vários MB e tira metadados (EXIF) do arquivo.
 */
export async function resizeImage(file: Blob, maxSide: number, quality = 0.85): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Não foi possível ler esta imagem. Use um arquivo JPEG, PNG ou WebP.");
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Seu navegador não conseguiu processar a imagem.");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const toBlob = (type: string) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, quality));
  const webp = await toBlob("image/webp");
  if (webp && webp.type === "image/webp") return webp;
  const jpeg = await toBlob("image/jpeg");
  if (jpeg) return jpeg;
  throw new Error("Não foi possível reduzir a imagem.");
}
