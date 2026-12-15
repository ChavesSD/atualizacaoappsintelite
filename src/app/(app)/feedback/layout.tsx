import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import "@/modules/feedback/feedback.css";

export const metadata: Metadata = { title: "Feedback" };
export const dynamic = "force-dynamic";

/** Guarda de login do módulo: sem sessão, volta para o login e retorna aqui depois. */
export default async function FeedbackLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect("/login?next=/feedback");
  if (user.mustChangePassword) return null;
  return children;
}
