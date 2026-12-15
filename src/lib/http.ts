import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { db } from "./db";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
export const badRequest = (m: string) => new HttpError(400, m);
export const unauthorized = (m = "Não autenticado.") => new HttpError(401, m);
export const forbidden = (m = "Sem permissão para esta ação.") => new HttpError(403, m);
export const notFound = (m = "Não encontrado.") => new HttpError(404, m);
export const conflict = (m: string) => new HttpError(409, m);

type Handler<C> = (req: Request, ctx: C) => Promise<Response | object | null>;

/** Envolve um handler: valida origem em métodos mutáveis, traduz erros em JSON consistente. */
export function route<C = { params: Promise<Record<string, string>> }>(fn: Handler<C>) {
  return async (req: Request, ctx: C): Promise<Response> => {
    try {
      if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) assertSameOrigin(req);
      const out = await fn(req, ctx);
      return out instanceof Response ? out : NextResponse.json(out);
    } catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      if (e instanceof ZodError) {
        return NextResponse.json(
          { error: "Dados inválidos.", details: e.issues.map((i) => `${i.path.join(".") || "corpo"}: ${i.message}`) },
          { status: 400 },
        );
      }
      console.error("[api] erro inesperado", e);
      return NextResponse.json({ error: "Erro interno." }, { status: 500 });
    }
  };
}

/** Defesa adicional contra CSRF (além de SameSite=Lax): Origin, quando presente, deve coincidir com o Host. */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let oh: string;
  try {
    oh = new URL(origin).host;
  } catch {
    throw forbidden("Origem inválida.");
  }
  if (oh !== host) throw forbidden("Origem não permitida.");
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw badRequest("Corpo JSON inválido.");
  }
}

/**
 * IP do cliente. O cabeçalho X-Forwarded-For pode vir forjado pelo cliente no começo da lista;
 * cada proxy confiável acrescenta o endereço que viu no FIM. Por isso contamos a partir da direita:
 * TRUSTED_PROXY_HOPS = quantos proxies confiáveis existem na frente do app (Render = 1, padrão).
 * Com 0 o cabeçalho é ignorado (execução local ou sem proxy).
 */
export function clientIp(req: Request): string {
  const hops = Math.max(0, Number(process.env.TRUSTED_PROXY_HOPS ?? (process.env.NODE_ENV === "production" ? 1 : 0)) || 0);
  if (hops === 0) return "local";
  const parts = (req.headers.get("x-forwarded-for") ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  return parts[parts.length - hops] ?? parts[0] ?? "local";
}

/**
 * Limitador de tentativas guardado no banco (tabela RateBucket): vale para todas as instâncias do app,
 * sobrevive a reinícios e não cresce sem limite. Uma única instrução atômica por verificação.
 */
export async function rateLimit(key: string, max: number, windowMs: number): Promise<void> {
  const now = new Date(); // uma única fonte de tempo (a do app), sem depender do fuso do banco
  const reset = new Date(now.getTime() + windowMs);
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateBucket" ("key", "count", "resetAt") VALUES (${key}, 1, ${reset})
    ON CONFLICT ("key") DO UPDATE SET
      "count"   = CASE WHEN "RateBucket"."resetAt" < ${now} THEN 1 ELSE "RateBucket"."count" + 1 END,
      "resetAt" = CASE WHEN "RateBucket"."resetAt" < ${now} THEN ${reset} ELSE "RateBucket"."resetAt" END
    RETURNING "count"`;
  // Limpeza ocasional dos contadores vencidos (1 em cada 200 chamadas).
  if (Math.random() < 0.005) void db.rateBucket.deleteMany({ where: { resetAt: { lt: new Date() } } }).catch(() => {});
  if ((rows[0]?.count ?? 0) > max) throw new HttpError(429, "Muitas tentativas. Aguarde alguns minutos e tente novamente.");
}
export async function resetRateLimit(key: string): Promise<void> {
  await db.rateBucket.deleteMany({ where: { key } }).catch(() => {});
}

/**
 * Lê um formulário multipart com limite rígido de bytes, mesmo sem Content-Length (Transfer-Encoding: chunked):
 * interrompe a leitura ao passar do limite, em vez de carregar o corpo inteiro na memória.
 */
export async function limitedFormData(req: Request, maxBytes: number, tooBigMessage: string): Promise<FormData> {
  if (Number(req.headers.get("content-length") ?? 0) > maxBytes) throw badRequest(tooBigMessage);
  if (!req.body) throw badRequest("Formulário inválido.");
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      throw badRequest(tooBigMessage);
    }
    chunks.push(value);
  }
  try {
    return await new Response(Buffer.concat(chunks), { headers: { "content-type": req.headers.get("content-type") ?? "" } }).formData();
  } catch {
    throw badRequest("Formulário inválido.");
  }
}
