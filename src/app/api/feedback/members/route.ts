import { requireUser } from "@/lib/auth";
import { route } from "@/lib/http";
import { listMembers } from "@/modules/feedback/lib/service";

export const dynamic = "force-dynamic";

/** Usuários ativos (destinatários possíveis) com setor, papel, foto, skills e taxa de resolução. Sem dados de conta. */
export const GET = route(async () => {
  await requireUser();
  return listMembers();
});
