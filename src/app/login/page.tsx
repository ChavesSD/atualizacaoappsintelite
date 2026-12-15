import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";
import { BrandBar, BrandFooter } from "@/components/Brand";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getUser()) redirect(next);
  return (
    <>
      <BrandBar />
      <main className="container" style={{ paddingTop: 32 }}>
        <div className="card stack">
          <h1>Entrar no SuportHub</h1>
          <p className="muted">Acesso da equipe Intelite. Clientes não precisam de login: o tutorial de atualização é aberto.</p>
          <LoginForm next={next} />
        </div>
      </main>
      <BrandFooter />
    </>
  );
}
