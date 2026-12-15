import { z } from "zod";
import { requireStaff, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { SETTING_HOSTS, getAppLinks, setAppLinks, videoHosts } from "@/modules/atualizacao/lib/content";
import { db } from "@/lib/db";
import { badRequest, readJson, route } from "@/lib/http";
import { parseHosts } from "@/modules/atualizacao/lib/video";

export const dynamic = "force-dynamic";

const current = async () => ({ videoHosts: (await videoHosts()).join("\n"), links: await getAppLinks() });

export const GET = route(async () => {
  await requireStaff();
  return current();
});

const schema = z.object({
  videoHosts: z.string().max(2000).optional(),
  links: z.array(z.string().max(500)).max(10).optional(),
});

/** Links de download do APK e domínios de vídeo chegam a todo cliente: só o administrador altera. */
export const PUT = route(async (req) => {
  const me = await requireUser("ADMIN");
  const b = schema.parse(await readJson(req));
  if (b.videoHosts !== undefined) {
    const hosts = parseHosts(b.videoHosts);
    if (b.videoHosts.trim() && hosts.length === 0) throw badRequest("Informe domínios válidos, um por linha (ex.: videos.intelite.com.br).");
    await db.setting.upsert({ where: { key: SETTING_HOSTS }, update: { value: hosts.join("\n") }, create: { key: SETTING_HOSTS, value: hosts.join("\n") } });
  }
  if (b.links) {
    try {
      await setAppLinks(b.links);
    } catch (e) {
      throw badRequest((e as Error).message);
    }
  }
  await audit(me, "atualizacao.config.update", undefined, { campos: Object.keys(b), ...(b.links ? { links: b.links } : {}), ...(b.videoHosts !== undefined ? { videoHosts: b.videoHosts } : {}) });
  return current();
});
