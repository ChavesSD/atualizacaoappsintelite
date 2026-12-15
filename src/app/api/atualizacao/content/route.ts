import { route } from "@/lib/http";
import { publicContent } from "@/modules/atualizacao/lib/content";

export const dynamic = "force-dynamic";

export const GET = route(async () => publicContent());
