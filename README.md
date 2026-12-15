# SuportHub — Intelite Tecnologia

Central única das ferramentas de suporte da Intelite. Um só aplicativo (**Next.js 15 + React 19 + TypeScript**, **PostgreSQL/Prisma**, tema escuro) com:

| Módulo | Rota | Quem usa | O que faz |
|---|---|---|---|
| **Atualização de apps** | `/atualizacao` | cliente (sem login) | Passo a passo em texto e vídeo para atualizar o Atendimento Inteligente no Mini PC, conferência da tela por foto e avaliação. |
| **Repositório** | `/repositorio` | suporte | APKs, documentos, imagens e tutoriais vindos do Google Drive, links úteis e mensagens prontas para copiar. |
| **Feedback** | `/feedback` | equipe (login) | Feedback entre colegas (anônimo opcional), indicadores por setor, perfil e habilidades. |
| **Imersão AI** | `/imersao` | clientes e vendas | Simulador 3D da jornada do paciente numa clínica com o Atendimento Inteligente. |
| **Administração** | `/admin` | ADMIN e SUPERVISOR | Envios dos clientes, conteúdo do tutorial, usuários, auditoria. |

O hub (`/`) mostra os módulos; cartões que exigem login levam ao login e voltam. Arquitetura, convenções e como criar um módulo novo: [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md).

## Rodar localmente

```bash
npm install
npm run dev
```

Sobe um PostgreSQL local (pasta `.local-db`), cria as tabelas, cadastra o conteúdo inicial e abre http://localhost:3000. Administrador local: `admin@intelite.local` / `trocar-esta-senha-123` (senha padrão **só em banco local**). Na primeira vez cria o `.env` a partir do `.env.example`.

| Comando | Para quê |
|---|---|
| `npm run dev` | Tudo em um (banco local + app) |
| `npm run dev:next` | Só o app, com `DATABASE_URL` externo |
| `npm run typecheck` | Checagem de tipos |
| `npm test` | Testes unitários (vitest) |
| `NEXT_DIST_DIR=.next-build npx next build && NEXT_DIST_DIR=.next-build npm run test:e2e` | Fluxos completos no navegador (celular e desktop, acessibilidade) |
| `npm run db:push` / `npm run db:seed` | Atualiza as tabelas / cadastra conteúdo e administrador |

## Contas e acesso

- Uma conta por pessoa (`User`) para todos os módulos: **ADMIN** (tudo), **SUPERVISOR** (administração, gerencia colaboradores), **EMPLOYEE** (feedback e repositório). Login por e-mail ou apelido.
- Sessão por cookie HttpOnly assinado (12 h). Trocar a senha ou desativar a conta encerra as sessões abertas. Senha criada, redefinida ou importada por outra pessoa é provisória: o acesso fica restrito a **Minha conta** até a troca. Administrador e supervisor usam senha de pelo menos 10 caracteres.
- Ações administrativas ficam registradas em **Administração → Auditoria**.
- Cliente do tutorial não tem conta: o progresso fica salvo por cookie no aparelho.

## Atualização: APK, vídeos e conteúdo

- **Download do app**: o mesmo APK híbrido serve totem e painel. As opções que o cliente vê: links curtos (editáveis em **Administração → Conteúdo do tutorial**, até 5, só https) e, por último, o download direto (`/api/download`, aceita retomar com `Range`).
- **Nova versão do APK**: coloque o arquivo em [`downloads/`](downloads), ajuste `APP` em [`src/modules/atualizacao/lib/downloads.ts`](src/modules/atualizacao/lib/downloads.ts) e faça o deploy.
- **Vídeos** do tutorial: [`downloads/videos`](downloads/videos). Como refazer: [`tools/video-atualizacao`](tools/video-atualizacao) (usa o Mini PC; não faz parte do deploy).
- Textos das etapas, links e domínios de vídeo: **Administração → Conteúdo do tutorial**. Linhas especiais: `[[downloads]]` (opções de download) e `[[video:ajustar]]` (vídeo de ajuste de tela).
- Regra de negócio: **declarado ≠ confirmado** — o cliente declara que a tela está correta; só a equipe confirma, e isso exige foto aprovada.

## Publicar no Render

Todas as variáveis de produção estão em `.env.production` (fora do Git, com segredos gerados): no serviço do Render, **Environment → Add from .env**.

O [`render.yaml`](render.yaml) descreve o app e o PostgreSQL (nomes mantidos para não criar serviços novos: o endereço público e os links curtos do APK continuam valendo).

1. Render → **New → Blueprint** → escolha este repositório; informe `ADMIN_EMAIL` e `ADMIN_PASSWORD`.
2. Confira os planos (app `0.5c-512mb`, banco `0.1c-256mb`) e a região. `SESSION_SECRET` é gerado sozinho.
3. O comando de início confere o ambiente (`scripts/preflight.ts`: recusa banco local, segredo curto/de exemplo, senha de exemplo), cria/atualiza as tabelas **sem apagar dados**, cria o administrador inicial (`ADMIN_EMAIL`/`ADMIN_PASSWORD`) se ainda não houver e sobe o app. `/api/health` serve de verificação.
4. Fotos e imagens ficam no PostgreSQL (`STORAGE_DRIVER=db`), porque o disco do Render é efêmero.

Use um banco PostgreSQL **novo** (o sistema começa do zero: sem dados do Feedback nem das versões antigas). O link que você divulga aos clientes passa a ser `https://<domínio>/atualizacao` (a raiz `/` agora é o hub); os links curtos do APK continuam funcionando.

Em plano gratuito o serviço “dorme” e demora a acordar; para uso em campo prefira plano pago. Se o build faltar memória no plano de 512 MB, suba o plano.

Outras formas: `Dockerfile` e `docker-compose.yml` (não testados nesta máquina). Em qualquer ambiente use HTTPS, `SESSION_SECRET` forte e troque a senha do administrador em **Minha conta**. Os limites de tentativas (login e envios públicos) ficam no PostgreSQL (tabela `RateBucket`), então valem para todas as instâncias. O IP vem de `X-Forwarded-For` contando a partir da direita: ajuste `TRUSTED_PROXY_HOPS` (padrão 1 em produção) ao número de proxies na frente do app. Só o administrador altera os links de download do APK e os domínios de vídeo.

## Abrir de outros computadores da rede

`npm run dev` escuta em todas as interfaces e mostra os endereços (ex.: `http://192.168.0.10:3000`). Se não abrir, libere a porta no firewall do Windows (PowerShell como administrador) e deixe a rede como **Privada**:

```powershell
New-NetFirewallRule -DisplayName "SuportHub" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private
```

Em produção por HTTP na rede interna, defina `COOKIE_SECURE=false` (sem isso o navegador descarta o cookie de sessão).

## Estrutura

```
prisma/          banco único (schema.prisma) e seed
scripts/         dev (Postgres local + Next) e preflight (confere o ambiente no deploy)
src/app/         rotas: páginas e APIs finas (validam, chamam o módulo, respondem)
src/modules/     um diretório por módulo: atualizacao, feedback, repositorio, imersao
src/components/  só o que é compartilhado (moldura, navegação, ícones, confirmação)
src/lib/         só o que é compartilhado (banco, sessão, http, senhas, arquivos…)
public/          brand/ (logos), app-screens/ (capturas do app), imersao/ (áudio, mídia, fontes)
downloads/       APK e vídeos do tutorial servidos pelas APIs (veja downloads/README.md)
docs/            arquitetura e documentação por módulo (índice em docs/README.md)
tools/           ferramentas de bastidor (vídeos do tutorial); não fazem parte do deploy
tests/           unitários (vitest) e navegador (Playwright)
```

Onde mexer para… ver "Onde fica cada coisa" em [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md).
