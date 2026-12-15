# Módulo Imersão AI

Simulador 3D (navegador) da jornada do paciente numa clínica com o Atendimento Inteligente. Dados fictícios, sem login e sem banco.

- `core/` regras puras e testadas (jornada, simulação, relatórios) · `game/` estado, cena 3D, áudio, narração · `voxel/` blocos e texturas · `ui/` telas e janelas.
- `ImersaoApp.tsx` raiz do jogo · `imersao.css` estilos isolados sob `.imersao-root` (único lugar com Tailwind).
- Rota: `src/app/imersao` (carrega o jogo só no navegador). Ativos em `public/imersao/` (áudio, mídia, fontes) e `public/brand/`.
- Guia completo (controles, textos, configuração): `docs/modulos/imersao/README.md`.
