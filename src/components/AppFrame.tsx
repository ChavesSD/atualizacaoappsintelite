import { getUser } from "@/lib/auth";
import { AppNav } from "./AppNav";
import { BrandFooter } from "./Brand";
import { MustChangePassword } from "./MustChangePassword";

/**
 * Moldura padrão das telas internas (hub, admin, feedback, repositório): link de pular, navegação única,
 * conteúdo e rodapé. O tutorial do cliente e a experiência 3D têm moldura própria.
 */
export async function AppFrame({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  return (
    <>
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <AppNav user={user ? { name: user.name, role: user.role, mustChange: user.mustChangePassword } : null} />
      <main id="conteudo" className="container wide" tabIndex={-1}>
        {user?.mustChangePassword && <MustChangePassword />}
        {children}
      </main>
      <BrandFooter />
    </>
  );
}
