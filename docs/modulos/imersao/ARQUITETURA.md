# Arquitetura — Atendimento Inteligente (Experiência Imersiva 3D)

## Decisão de stack
React 19 + TypeScript + Next.js 15 (rota `/imersao`, carregada só no navegador) · Three.js via React Three Fiber/Drei · Zustand · Tailwind 4 · Recharts · jsPDF · Vitest.
As animações de interface são CSS (Framer Motion foi removido). Back-end Node/PostgreSQL/Prisma: **adiado**; a simulação roda 100% no navegador, com dados fictícios, e PDF/CSV são gerados localmente.

## Camadas (`src/modules/imersao`)
| Pasta | Responsabilidade |
|---|---|
| `core/` | TypeScript puro, sem React/Three. `types`, `config` (categorias, setores, tempos), `journey` (máquina de estados que bloqueia transições inválidas), `simulation` (fila, senhas, chamadas, decisões), `reports` (métricas, etapas, análise e CSV derivados só do log de eventos). |
| `game/` | `store` (Zustand: liga UI ↔ simulação, agenda chamadas e respeita a pausa), `Scene` (clínica, totem, painel, jogador), `Npcs`, `Decor`, `Character`/`characters` (modelos procedurais), `input`/`interaction` (teclado + toque), `audio` (sinal), `narration`/`narrationTexts` (voz, MP3, legendas), `settings`, `world` (layout e colisões). |
| `voxel/` | Biblioteca do visual estilo Minecraft: texturas pixel art geradas por código (`textures.ts`) e o bloco `Vox` com brilho fixo por face, sem luzes em tempo real. |
| `ui/` | Telas e modais: intro narrada, seleção, totem, recepção, consulta, exame, tutorial, pausa, fim, dashboard, créditos, controles de toque, legendas. |

## Fluxo de dados
Ação do jogador → `store` → `Simulation` emite `SimEvent` (valida com `journey`) → `events` no store → UI, painel 3D e relatórios leem o mesmo log. Chamadas de senha são agendadas por `later()` (congeladas na pausa) e geram evento + sinal + anúncio.

## Estados da jornada
`arrived → waiting_reception → in_reception → waiting_doctor → in_consultation → (waiting_exam | waiting_service → in_exam → in_consultation)* → discharged → departed`.
Eventos: patient_arrived, ticket_requested, ticket_issued, ticket_called, reception_started/completed, doctor_called, consultation_started/completed, exam_requested, referral_requested, exam_called/started/completed, patient_discharged, patient_departed.

## Pontos de extensão
- Novas categorias/setores/tempos: `core/config.ts` (sem mudar a lógica).
- Novos textos e narrações: `game/narrationTexts.ts` + MP3 em `public/imersao/audio`.
- Personagens: `characters.ts` define os 4 jogáveis e `BlockyCharacter.tsx` os desenha (skin em pixel art por código). O carregador de GLB foi removido para manter um único visual em blocos.
- Back-end: persistir `events` por `POST /events` e gerar relatórios multi-paciente (ainda não existe).

## Desempenho
Visual em blocos com material básico (sem luzes nem sombras em tempo real) e sombras blob; resolução limitada em dispositivos de toque; PDF, gráficos, seleção e créditos carregados sob demanda; bloco `three` separado (~361 KB gzip).

## Referências visuais
`public/`: tela do totem, impressão da senha, tela do painel e logos copiados de `Suporte Intelite/Atualização/public`.

## Estado e pendências
Ver [FUNCIONALIDADES.md](FUNCIONALIDADES.md) (o que está pronto, o que depende de material externo e resultados de testes) e a publicação do SuportHub (`render.yaml`: é a mesma do site, não há deploy separado).
