import os from "node:os";

/** Endereços IPv4 desta máquina: com eles o app pode ser aberto de outros computadores da rede (modo dev). */
const lanHosts = Object.values(os.networkInterfaces())
  .flat()
  .filter((i) => i && i.family === "IPv4" && !i.internal)
  .map((i) => i.address);

const dev = process.env.NODE_ENV !== "production";

/**
 * Política de segurança de conteúdo.
 *  - 'unsafe-inline' em script/style: exigência do Next.js (hidratação) sem nonce por requisição.
 *  - frame-src https:  → os domínios de vídeo do tutorial são editáveis no admin (YouTube, Vimeo, vídeos da Intelite…).
 *  - img/media com blob: e data: → o totem 3D, a experiência 3D e as miniaturas geram texturas e áudio em memória.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://drive.google.com https://*.googleusercontent.com https://lh3.googleusercontent.com",
  "media-src 'self' blob: data:",
  "font-src 'self' data:",
  `connect-src 'self' blob: data:${dev ? " ws: wss:" : ""}`,
  "worker-src 'self' blob:",
  "frame-src https:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Permite compilar em outra pasta (ex.: NEXT_DIST_DIR=.next-build) sem atrapalhar um servidor de desenvolvimento aberto.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  reactStrictMode: true,
  serverExternalPackages: ["@prisma/client", "bcryptjs"],
  allowedDevOrigins: lanHosts,
  // Pacotes grandes: importa só o que é usado (menos JavaScript no navegador).
  experimental: { optimizePackageImports: ["recharts", "@react-three/drei"] },

  async redirects() {
    return [{ source: "/admin/login", destination: "/login", permanent: true }];
  },
  async rewrites() {
    // Endereço público e estável do APK: os links curtos (is.gd/aihib20…) apontam para ele.
    return [{ source: "/api/download", destination: "/api/atualizacao/download" }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
          { key: "Content-Security-Policy", value: csp },
          ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]),
        ],
      },
      // Arquivos versionados pelo Next são imutáveis; o restante de /public usa o cache padrão do navegador.
      { source: "/_next/static/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
};
export default nextConfig;
