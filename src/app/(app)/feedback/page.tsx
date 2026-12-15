import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { avatarUrl } from "@/modules/feedback/lib/rules";
import { FeedbackApp } from "@/modules/feedback/components/FeedbackApp";

export default async function FeedbackPage() {
  const user = await getUser();
  if (!user) redirect("/login?next=/feedback");
  return <FeedbackApp me={{ id: user.id, name: user.name, role: user.role, sector: user.sector, avatarUrl: avatarUrl(user.id, user.avatarKey) }} />;
}
