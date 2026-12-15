# Imersão AI no SuportHub

Experiência 3D (pixel art, estilo bloquinhos) que mostra a jornada do paciente numa clínica com o Atendimento Inteligente da Intelite: totem, painel de chamadas, recepção, consulta, exames e relatórios do gestor. Roda 100% no navegador, com dados fictícios. Rota: **`/imersao`** (tela cheia, sem a navegação do hub).

## Como jogar
Título → introdução narrada → escolha do personagem → clínica. Siga o "Objetivo atual" no canto da tela; chegue perto de um ponto marcado e interaja.

| Ação | Teclado / mouse | Celular |
|---|---|---|
| Andar / correr | WASD (Shift corre) | joystick na tela |
| Girar câmera | arrastar com o mouse ou Q | arrastar / botões |
| Interagir | E | botão E |
| Pausa (volume, legendas, reduzir movimento, voltar ao hub) | Esc ou botão II | botão II |

"Reduzir movimentos de câmera" segue `prefers-reduced-motion` por padrão e pode ser mudado no menu de pausa.

## Estrutura
- `src/modules/imersao/core/` regras puras (jornada, simulação, relatórios), com testes.
- `src/modules/imersao/game/` estado (zustand), cena 3D, personagens, áudio, narração, entrada.
- `src/modules/imersao/voxel/` blocos e texturas pixel geradas por código.
- `src/modules/imersao/ui/` telas e modais (React/Tailwind).
- `src/modules/imersao/ImersaoApp.tsx` raiz do jogo; `imersao.css` estilos isolados sob `.imersao-root`.
- `src/app/imersao/` rota: `layout.tsx` (fontes, CSS, `.imersao-root`), `ImersaoClient.tsx` (`next/dynamic` com `ssr:false`).
- `public/imersao/` `audio/` (narração MP3 + `manifest.json`), `media/` (vídeo da campanha), `fonts/` (fonte dos textos 3D); logos em `public/brand/` e capturas do app em `public/app-screens/`.

Detalhes em [ARQUITETURA.md](ARQUITETURA.md) e [FUNCIONALIDADES.md](FUNCIONALIDADES.md).

## Alterar textos e configuração
- Categorias de atendimento, setores, tempos e regras da simulação: `src/modules/imersao/core/config.ts`.
- Falas e legendas: `src/modules/imersao/game/narrationTexts.ts`; para voz gravada, ponha `<chave>.mp3` em `public/imersao/audio/narracao/` e liste a chave em `public/imersao/audio/manifest.json`.
- Testes: `npx vitest run src/modules/imersao`.

## Notas de integração
- Estilo: Tailwind v4 só neste módulo (sem preflight); `postcss.config.mjs` + `postcss-escala-rem.cjs` escopam as utilidades sob `.imersao-root` e convertem rem para a base de 21 px do jogo.
- Textos 3D (troika) usam a fonte VT323 local e rodam sem worker, por causa da CSP do site (sem `blob:` em `script-src`, sem CDN em `connect-src`).
