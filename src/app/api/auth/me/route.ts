import { requireUserPending } from "@/lib/auth";
import { route } from "@/lib/http";
import { toPublicUser } from "@/lib/users";

export const dynamic = "force-dynamic";

/** Quem sou eu: dados públicos da sessão atual (401 sem sessão). */
export const GET = route(async () => toPublicUser(await requireUserPending()));
