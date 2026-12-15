# Arquitetura do SuportHub

Um único aplicativo **Next.js 15 (App Router) + React 19 + TypeScript**, com **PostgreSQL (Prisma)**, que reúne os módulos de suporte da Intelite.
O visual e o padrão de código são os do antigo projeto "Atualização" (tema preto, Geist, tokens CSS).

## Módulos

| Módulo | Rota | Acesso | Origem |
|---|---|---|---|
| Hub | `/` | público (cartões trancados exigem login) | novo |
| Atualização de apps | `/atualizacao` | público (cliente final) | projeto *Atualização* |
| Repositório | `/repositorio` | público | projeto *Repositório* (Vue → React) |
| Feedback | `/feedback` | login | projeto *Feedback* (Express + MongoDB, reescrito em Next + Prisma; começou do zero no banco novo) |
| Imersão AI | `/imersao` | público | projeto *Imersão AI* (Vite → Next, só no navegador) |
| Administração | `/admin` | ADMIN e SUPERVISOR | unificada |

O registro dos módulos fica em `src/lib/modules.ts` (hub e navegação leem dele).

## Estrutura de pastas

```
prisma/            schema.prisma (banco único) e seed.ts
scripts/           dev.mjs (Postgres local + Next), preflight.ts
src/
  app/
    (app)/         telas internas com a moldura padrão (AppFrame): hub, admin, conta, feedback, repositório
    atualizacao/   tutorial do cliente (moldura própria: logo + barra de etapas)
    imersao/       experiência 3D em tela cheia
    login/         login único
    api/
      auth/        login, logout, me, password
      admin/       users e as APIs administrativas de cada módulo (admin/atualizacao/…)
      atualizacao/ APIs públicas do tutorial
      feedback/    APIs do feedback
      repositorio/ APIs do repositório
      assets/ health/ download/
  components/      só o que é compartilhado: AppFrame, AppNav, Brand, Confirm, MustChangePassword, ui (Icon, Alert, Skeleton)
  lib/             só o que é compartilhado (tabela abaixo)
  modules/<chave>/ tudo do módulo: components/, lib/ (regras e acesso a dados), <chave>.css, README.md
public/            brand/ (logos), app-screens/ (capturas do totem e do painel), imersao/ (áudio, mídia, fontes)
downloads/         APK e vídeos servidos por /api/download e /api/atualizacao/videos
tests/unit | tests/e2e
docs/              este arquivo, README.md (índice) e modulos/<chave>/
tools/video-atualizacao/   gravação e montagem dos vídeos do tutorial (usa o Mini PC; não faz parte do deploy)
```

### `src/lib` — um arquivo, uma responsabilidade

| Arquivo | O que faz |
|---|---|
| `db.ts` | cliente Prisma único |
| `auth.ts` | sessão (cookie assinado), `getUser`, `requireUser`, `requireStaff`, cookie do cliente do tutorial |
| `crypto.ts` | hash/verificação de senha (scrypt, versões assíncronas) e regras de senha |
| `users.ts` | papéis, setores, `PUBLIC_USER`, regras `canManage` |
| `http.ts` | `route()`, erros, `rateLimit` (no banco), `clientIp`, leitura limitada de JSON/multipart |
| `client-api.ts` | `api()` para chamadas do navegador |
| `audit.ts` | trilha de auditoria |
| `storage.ts`, `upload.ts`, `files.ts`, `range.ts` | arquivos (disco ou banco), validação de imagem, servir arquivos e `Range` |
| `modules.ts` | registro dos módulos (hub e navegação) |
| `safe-next.ts`, `preflight.ts` | redirecionamento seguro após login; conferência de ambiente no deploy |

### Onde fica cada coisa

| Quero… | Mexo em |
|---|---|
| mudar um texto ou regra do tutorial do cliente | `src/modules/atualizacao/` (textos das etapas: Administração → Conteúdo) |
| criar uma API | `src/app/api/<módulo>/…/route.ts` com `route()`; a regra fica em `src/modules/<módulo>/lib/` |
| criar uma tela interna | `src/app/(app)/<rota>/page.tsx` (já vem com a moldura e a navegação) |
| criar um módulo novo | `src/modules/<chave>/` + rota em `src/app` + entrada em `src/lib/modules.ts` + `docs/modulos/<chave>/` |
| mudar cores, botões, formulários | `src/app/globals.css` (tokens e componentes) |
| mudar a logo ou capturas do app | `public/brand/` e `public/app-screens/` |
| trocar o APK ou os vídeos | `downloads/` (veja `downloads/README.md`) |
| mudar o banco | `prisma/schema.prisma` e `npx prisma db push` |
| acertar variáveis de ambiente | `.env.example` (documenta cada uma) |

Regras de dependência: `modules/X` pode importar de `components/`, `lib/` (compartilhados) e de si mesmo; **nunca de outro módulo**. `lib/` e `components/` nunca importam de `modules/`.

## Autenticação e papéis

- Uma conta única (`User`): `ADMIN`, `SUPERVISOR`, `EMPLOYEE`; setor `SUPORTE | COMERCIAL | RH | GERAL`. Login por `username` (e-mail ou apelido, minúsculo).
- Cookie `sh_session` (HttpOnly, SameSite=Lax, assinado com HMAC, 12 h) com `{u, v}`; `v` = `User.tokenVersion` (trocar a senha ou desativar derruba as sessões).
- Cliente do tutorial: cookie separado `ci_client` (envio anônimo).
- Em rota de API: `await requireUser()` (qualquer logado), `requireUser("ADMIN")` ou `requireStaff()` (ADMIN/SUPERVISOR). Em página (server component): `getUser()` e `redirect("/login?next=…")`.
- Senha provisória (`User.mustChangePassword`): `requireUser()` responde 403 até a troca; só `requireUserPending()` (me, senha, sair) passa. As telas redirecionam para `/conta`.
- Senhas: scrypt (salt por senha, comparação em tempo constante).
- Ações administrativas gravam em `AuditLog` via `audit(user, "acao.verbo", alvo, meta)`.

## Padrão de API

Todo handler usa `route()` de `src/lib/http.ts`: valida a origem em métodos que alteram dados (CSRF), converte erros (`HttpError`, `ZodError`) em JSON `{ error, details? }` e responde 500 genérico sem vazar detalhes. Entrada sempre validada com **zod**. Limite de tentativas com `await rateLimit(chave, max, janelaMs)`, guardado no PostgreSQL (`RateBucket`, uma instrução atômica), portanto compartilhado entre instâncias. Hash/verificação de senha usam as versões assíncronas (`hashPasswordAsync`/`verifyPasswordAsync`). Chamadas do navegador usam `api()` de `src/lib/client-api.ts`.

## Interface

- Tokens, layout, botões, formulários, selos, avisos, tabelas e esqueletos: `src/app/globals.css` (leia as classes antes de criar outras: `.card`, `.btn`, `.btn.primary`, `.field`, `.alert`, `.badge`, `.kpis`, `.tablewrap`, `.row`, `.stack`, `.muted`, `.small`, `.user-text`, `.module-card`…).
- Estilo específico de um módulo fica em `src/modules/<chave>/<chave>.css`, importado no `layout.tsx` da rota do módulo, com classes prefixadas (`fb-`, `repo-`, …). Nada de Tailwind fora da Imersão.
- Ícones: `Icon` de `src/components/ui.tsx` (acrescente ao conjunto se faltar um; um único traço e peso).
- Acessibilidade: contraste ≥ 4,5:1, foco visível, rótulos em todos os campos, estados (carregando, vazio, erro), alvos de toque ≥ 44 px, sem rolagem horizontal no celular, `prefers-reduced-motion`.
- Nada de emojis ou glifos como ícones.

## Arquivos e imagens

`storage()` (`src/lib/storage.ts`) guarda arquivos no disco (dev) ou no PostgreSQL (`STORAGE_DRIVER=db`, produção no Render). Imagens enviadas são validadas pelos bytes com `sniffImage` (`src/lib/upload.ts`). O banco guarda só a **chave**, nunca a imagem dentro da linha.

## Configuração

Variáveis em `.env.example`. Em produção o `scripts/preflight.ts` recusa subir com valores de exemplo. O deploy (Render) está em `render.yaml`.

## Testes

- `npm test` — unitários (vitest) em `tests/unit`.
- `npm run test:e2e` — Playwright (compile antes: `NEXT_DIST_DIR=.next-build npx next build`).
- `npx tsc --noEmit` — tipos.
