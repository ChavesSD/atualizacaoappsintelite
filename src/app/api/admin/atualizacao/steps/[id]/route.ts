import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { videoHosts } from "@/modules/atualizacao/lib/content";
import { db } from "@/lib/db";
import { badRequest, notFound, readJson, route } from "@/lib/http";
import { resolveVideo } from "@/modules/atualizacao/lib/video";

const schema = z.object({
  title: z.string().trim().min(2).max(200),
  instructions: z.string().trim().min(1).max(8000), // um passo por linha
  warning: z.string().trim().max(500).nullish(),
  imagePath: z.string().trim().max(200).nullish(),
  videoUrl: z.string().trim().max(1000).nullish(),
  videoTitle: z.string().trim().max(200).nullish(),
  active: z.boolean(),
});

export const PUT = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const me = await requireStaff();
  const b = schema.parse(await readJson(req));
  if (b.videoUrl) {
    const v = resolveVideo(b.videoUrl, await videoHosts());
    if (!v.ok) throw badRequest(`Vídeo: ${v.reason}`);
  }
  const id = (await params).id;
  if (!(await db.step.findUnique({ where: { id }, select: { id: true } }))) throw notFound("Etapa não encontrada.");
  const saved = await db.step.update({
    where: { id },
    data: { title: b.title, instructions: b.instructions, warning: b.warning || null, imagePath: b.imagePath || null, videoUrl: b.videoUrl || null, videoTitle: b.videoTitle || null, active: b.active },
  });
  await audit(me, "atualizacao.etapa.update", id, { titulo: b.title });
  return saved;
});
