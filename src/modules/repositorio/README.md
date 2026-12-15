# Módulo Repositório

Arquivos e links do suporte (APKs, documentos, imagens, tutoriais, mensagens prontas), lidos da pasta pública do Google Drive.

- `components/` — `RepositorioApp` (busca, árvore, copiar).
- `lib/` — `drive.ts` (leitura da pasta do Drive, com limites de tempo e tamanho), `tree.ts`, `search.ts`, `static-blocks.ts`, `text.ts`, `types.ts`.
- `config.ts` — blocos estáticos (links e mensagens prontas) e a pasta do Drive.
- `repositorio.css` — estilos prefixados com `repo-`.
- Rotas: `src/app/(app)/repositorio` e `src/app/api/repositorio/*` (somente host do Google Drive; com limite de tentativas).

Para mudar links ou mensagens prontas, edite `config.ts`.
