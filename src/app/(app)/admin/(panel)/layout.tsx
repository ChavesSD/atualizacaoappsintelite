import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser, isStaff } from "@/lib/auth";
import { AdminTabs } from "./AdminTabs";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Administração", template: "%s · Administração · SuportHub" } };

/** Só administrador e supervisor entram. Quem não tem sessão vai para o login e volta para cá. */
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect("/login?next=/admin");
  if (user.mustChangePassword) return null; // a moldura mostra o aviso e leva a "Minha conta"
  if (!isStaff(user)) redirect("/");
  return (
    <div className="stack">
      <AdminTabs />
      {children}
    </div>
  );
}
