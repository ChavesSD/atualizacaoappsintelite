import { endSession } from "@/lib/auth";
import { route } from "@/lib/http";

/** Sair: apaga o cookie deste aparelho. (A senha trocada ou a conta desativada derrubam todas as sessões.) */
export const POST = route(async () => {
  await endSession();
  return { ok: true };
});
