# Módulo Atualização de apps

Tutorial público (sem login) para o cliente atualizar o aplicativo do Atendimento Inteligente no Mini PC, com envio de foto da tela para conferência da equipe.

- `components/` — `TutorialApp.tsx` (fluxo em fases), `Totem3D.tsx`/`TvArt.tsx` (ilustrações), vídeo e etapas.
- `lib/` — `submissions.ts` (regras do envio e das fotos), `flow.ts` (fases e rótulos), `stats.ts` (indicadores), `content.ts` (etapas editáveis), `downloads.ts`, `video*.ts` (vídeos e capítulos).
- `atualizacao.css` — estilos do módulo (classes sem prefixo global só dentro dele; o restante vem de `src/app/globals.css`).
- Rotas: `src/app/atualizacao` (página), `src/app/api/atualizacao/*` (cliente), `src/app/api/admin/atualizacao/*` (equipe).
- Produto e tom de voz: `docs/modulos/atualizacao/PRODUCT.md`.

Regras: o cliente é identificado só pelo cookie `ci_client`; fotos passam por `sniffImage`/`stripMetadata`; status do envio segue `flow.ts` e é validado no servidor.
