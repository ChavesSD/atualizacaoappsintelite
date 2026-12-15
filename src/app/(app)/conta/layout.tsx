import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Minha conta" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  if (!(await getUser())) redirect("/login?next=/conta");
  return children;
}
