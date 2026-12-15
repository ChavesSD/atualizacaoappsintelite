# Módulo Feedback

Avaliações entre colegas (anônimo opcional), indicadores por setor, perfil e habilidades. Exige login.

- `components/` — `FeedbackApp`, abas (`Tabs`), enviar, meus feedbacks, equipe, visão geral.
- `lib/` — `service.ts` (acesso a dados), `rules.ts` (quem vê/edita o quê, anonimato), `schemas.ts` (zod), `stats.ts`, `constants.ts`, `client.ts`.
- `feedback.css` — estilos prefixados com `fb-`.
- Rotas: `src/app/(app)/feedback` e `src/app/api/feedback/*`.

Regras: o autor de um feedback anônimo nunca sai do servidor; anexos e fotos de perfil têm metadados removidos (`stripMetadata`); contas vêm de `User` (não há cadastro próprio).
