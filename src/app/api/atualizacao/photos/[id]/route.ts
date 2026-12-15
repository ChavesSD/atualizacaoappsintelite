import { getSubmissionId, getUser, isStaff } from "@/lib/auth";
import { forbidden, route } from "@/lib/http";
import { photoFile } from "@/modules/atualizacao/lib/submissions";

/** Foto: somente o próprio cliente (cookie do envio) ou a equipe (administrador/supervisor). */
export const GET = route<{ params: Promise<{ id: string }> }>(async (_req, { params }) => {
  const f = await photoFile((await params).id);
  const u = await getUser();
  if (!(u && !u.mustChangePassword && isStaff(u)) && (await getSubmissionId()) !== f.submissionId) throw forbidden();
  return new Response(new Uint8Array(f.data), { headers: { "Content-Type": f.mime, "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff" } });
});
