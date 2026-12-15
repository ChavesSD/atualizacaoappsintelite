import type { Metadata } from "next";
import "@/modules/repositorio/repositorio.css";

export const metadata: Metadata = { title: "Repositório" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
