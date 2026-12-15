"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Alert } from "@/components/ui";

/** Senha provisória (criada ou redefinida por outra pessoa): leva para “Minha conta” até que ela seja trocada. */
export function MustChangePassword() {
  const path = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (path !== "/conta") router.replace("/conta");
  }, [path, router]);
  return (
    <Alert tone="warn" role="alert">
      Sua senha é provisória. Defina uma senha nova abaixo para liberar o acesso ao SuportHub.
    </Alert>
  );
}
