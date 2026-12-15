# Funcionalidades, pendências e testes

> Documento trazido do projeto original (Vite). No SuportHub o código está em `src/modules/imersao/`, a rota em `src/app/imersao/` e os arquivos estáticos em `public/imersao/`. Trechos históricos que citam `vite`, `npm run lint` ou `npm run build` do projeto antigo foram mantidos como registro.

Legenda: ✅ implementado e verificado · 🟡 implementado, verificação parcial · ⛔ não implementado / depende de material externo.

## Implementado
| Área | Estado | Observação |
|---|---|---|
| Tela de abertura e introdução narrada (legendas sincronizadas, pular, repetir) | 🟡 | Voz do navegador; caminho de MP3 escrito mas sem arquivos para testar |
| Seleção de 4 personagens (3D girável, escolha persistente) | 🟡 | Modelos procedurais; só um foi visto na tela |
| Tutorial de controles (desktop e toque) | ✅ | Visto no celular emulado |
| Clínica 3D navegável, colisões, câmera 3ª pessoa | 🟡 | Movimento testado de forma parcial |
| Totem (UI fiel à tela real, senha D/E, recibo animado) | 🟡 | Lógica testada; tela só vista em parte |
| Painel de chamadas (senha, local, histórico, destaque, sinal sonoro, voz) | 🟡 | Chamadas são eventos reais; som/voz não foram ouvidos |
| Recepção (diálogo, formulário fictício, confirmação) | 🟡 | Lógica testada; formulário não digitado em navegador |
| Consulta com 3 decisões que mudam o fluxo | 🟡 | Coberto por testes; tela de consulta vista, decisões não clicadas |
| Exames/encaminhamentos repetíveis, saída, encerramento | 🟡 | Coberto por testes de store; não percorrido andando |
| Painel do gestor (indicadores, 4 gráficos, análise, histórico) | ✅ | Calculado só dos eventos |
| Exportação CSV e PDF | 🟡 | Código compila; arquivos não abertos |
| NPCs (pacientes, equipe, enfermeira andando, conversas, reação às chamadas) | 🟡 | Enfermeira e balão vistos; reações não |
| Narração contextual, controles de áudio, legendas, falha de áudio não bloqueia | 🟡 | Ver acima |
| Celular: joystick, câmera por toque, botão E, qualidade reduzida | 🟡 | Joystick simulado; sem aparelho real |
| Pausa (ESC), reduzir movimento, reiniciar, créditos | ✅ | Menu e créditos vistos; pausa congela chamadas (teste) |
| Configuração sem alterar lógica (categorias, setores, tempos, textos) | ✅ | `core/config.ts`, `narrationTexts.ts` |

## Depende de material externo / não implementado
- ⛔ Modelos 3D reais de personagens/clínica/totem (GLB) e animações profissionais. Hoje: formas procedurais. Totem 3D existente em `Suporte Intelite/Atualização/src/components/Totem3D.tsx` ainda não foi portado.
- ⛔ Voz neural (Azure AI Speech ou equivalente): gerar MP3 e listar em `public/imersao/audio/manifest.json`.
- ⛔ Vídeos reais do totem/painel (Mini PC): não capturados (acesso ao equipamento não confirmado). Pasta e telas ainda não existem.
- ⛔ Site e contato comercial da Intelite na tela de créditos.
- ⛔ Back-end Node/PostgreSQL/Prisma: adiado. Não há persistência nem API. Tela de administração para configurar a experiência também não existe (só por arquivos).
- ⛔ Simulação de vários pacientes: o painel do gestor reflete apenas a jornada de um jogador.
- ⛔ Música ambiente opcional da tela de abertura; efeitos sonoros além do sinal de chamada.
- ⛔ Idiomas além do português (a config prevê, não há traduções).
- ⛔ Modelo de fala/IA e Web Audio avançado para narração dinâmica contextual.

## Resultado dos testes executados
- `npx tsc -b`: sem erros.
- `npm test`: 6 arquivos, **14 testes passando**. Cobrem: transições inválidas, jornada completa com exame, métricas/etapas/gargalo derivados de eventos, CSV, fluxo totem→painel→recepção→consultório, exame→volta ao médico→alta→saída, persistência do personagem, narração sem áudio, tutorial/interação, pausa congelando chamadas, reinício e créditos.
- `npm run lint`: 0 erros; alguns avisos de padrões de React Three Fiber (mutação de câmera/refs) conhecidos e inofensivos.
- `npm run build`: ok. Maior bloco: `three` ≈ 1,28 MB (≈ 361 KB gzip). PDF/gráficos carregam sob demanda.
- Verificação visual no navegador (janela de teste, instável para animação): abertura, introdução, seleção (um personagem), cena com NPCs, totem/recepção/consulta por modais, painel do gestor, tutorial e controles de toque (viewport 375×812 emulado), pausa e créditos.

### Não verificado (fazer antes de apresentar)
Jornada completa de ponta a ponta andando com o personagem; som e voz (qualquer navegador); PDF/CSV baixados e abertos; os quatro personagens na tela; celular físico; Safari/Firefox; desempenho em notebook fraco.

## Revisão ponta a ponta (2026-11-14)
Percorrido no navegador com cliques reais na interface: abertura → introdução (pular) → seleção (Seu Antônio) → tutorial → totem (senha D3 e recibo) → chamada na recepção → cadastro → chamada ao consultório → consulta (B, exames) → chamada à coleta → procedimento → volta ao médico → alta (A) → saída → painel do gestor → CSV e PDF gerados (arquivos válidos, `%PDF-1.3`). Registro de 16 eventos coerente; sem erros de console no fluxo.
Limitações do teste: o personagem foi posicionado por atalho de desenvolvimento (a janela de teste quase não anima). A caminhada foi validada por teste automático de alcance (grade de 0,2 m, mesma colisão do jogo): todos os pontos de interação são alcançáveis a pé a partir do ponto de partida. Som e voz continuam não ouvidos; celular físico e outros navegadores não testados.

## Diretriz complementar (qualidade gráfica) — situação
Lida em `PROMPT-MESTRE/DIRETRIZ COMPLEMENTAR — ESPECIAIS.md`. O visual atual **não atende ao padrão pedido**: personagens, mobília e equipamentos são formas primitivas. Faltam GLB/GLTF com materiais PBR, esqueletos e animações, totem com presença física (o totem 3D da pasta "Atualização" ainda não foi portado), pós-processamento e auditoria visual com capturas. Investigação: nenhuma Skill de Three.js/Blender encontrada na conta; Blender não instalado; nenhum arquivo `.glb` nas pastas do projeto.

## Melhorias visuais (totem e ambiente)
- Totem portado do projeto "Atualização" para React Three Fiber (`src/modules/imersao/game/Totem3D.tsx`): chapa branca com cabeça inclinada, janela de saída da senha, logo, caixa traseira com ventilação, base em L, tela com a captura real do aplicativo e tela de senha com o código emitido. Uma senha de papel sai pela janela quando a senha é emitida. Escala ≈ 1,5 m.
- Iluminação por ambiente procedural (Lightformers), névoa leve, sombras de 2048 px, piso de porcelanato com textura, parede de destaque azul atrás da recepção e balcão com tampo.
- Visto no navegador: totem com a tela do app e a tela de senha (preferencial, azul escuro), parede/logo, piso, enfermeira andando. **Não visto:** a senha de papel saindo pela janela (animação) e o totem de perto.
- Continuam primitivos: personagens, NPCs, cadeiras e demais móveis (ver "Diretriz complementar").

## Melhorias nos personagens
`src/modules/imersao/game/Character.tsx` reescrito com rig hierárquico: quadril → coxa → joelho → canela → pé e ombro → cotovelo → mão. Rosto com olhos (piscam), sobrancelhas, nariz, orelhas e boca; cabelo por estilo; óculos, bigode, gola, cinto, sapato com sola, mangas curtas/compridas e jaleco (médico). Animações: caminhada/corrida com joelhos e cotovelos, respiração, olhar ao redor parado e pose sentada com joelhos dobrados.
Visto no navegador: seleção (Marina, Seu Antônio e Dona Lúcia) e, no jogo, personagem jogável, recepcionista e enfermeira caminhando. **Não visto:** Carlos de perto, pacientes sentados com a nova pose, médico com jaleco. Continua sendo modelo procedural (sem malha esculpida, sem rig de esqueleto de GLB nem animações de captura).

## Auditoria visual (capturas reais do navegador)
Verificado: pacientes sentados (pose com joelhos dobrados na cadeira), consultório com médico de jaleco e óculos, sala de exames, totem de perto com a senha de papel saindo pela janela e tela de senha, Carlos e os demais na seleção.
Problemas achados e corrigidos: boca com aparência de carranca (trocada por boca com cantos para cima); cabelo em forma de "tigela" que deixava a nuca careca (camada traseira); orelha escura parecendo buraco (cor mais próxima da pele); pés desencaixados da canela (alinhados); consultório e sala de exames vazios (maca, armário, cadeira, computador, carrinho, banqueta, cortina e colisões); senha de papel muito pequena (aumentada). O teste de alcance a pé continua passando com os novos móveis.
Ainda não visto: corrida (Shift), reação dos pacientes às chamadas com balões, visitantes conversando de perto.

## Mobiliário da clínica (`src/modules/imersao/game/Furniture.tsx`)
Cadeiras de espera estofadas (assento, encosto inclinado, braços e pernas cromadas), balcão da recepção com tampo branco, LED, dois monitores, teclados, telefone, sino e cartaz, cadeira da recepcionista, mesa de centro com revistas, TV e relógio na sala de espera, portas de vidro com moldura e puxadores, consultório (maca com colchão e travesseiro, armário envidraçado, cadeiras, monitor, lixeira, álcool em gel, cartaz) e sala de exames (maca, armário, carrinho com monitor, banqueta, luminária articulada, suporte de soro). Colisões atualizadas; o teste de alcance a pé continua passando.
Visto no navegador: espera, recepção, consultório e sala de exames, portas. Ainda formas compostas por primitivas (sem malhas esculpidas nem texturas fotográficas).

## Revisão final (resumo)
- `tsc` sem erros; `npm test`: 7 arquivos, 16 testes passando; lint: 0 erros e alguns avisos de padrões do React Three Fiber (mutação da câmera, `Math.random` na textura do piso, `setState` em efeito); build ok (bloco `three` ≈ 1,34 MB, 380 KB gzip).
- Jornada completa repetida no navegador após todas as melhorias, agora pelo caminho **preferencial (E3) → encaminhamento complementar (C) → volta ao médico → alta → saída → painel do gestor → créditos**; eventos coerentes e sem erros de console.
- Versão de produção (`vite preview`): abertura, introdução, seleção, tutorial, jogo e pausa (ESC) funcionam; atalhos de desenvolvimento (`__game`, `__tp`, `__yaw`) não existem no build.
- **Segue sem teste:** som e voz (nunca ouvidos), celular físico, Safari/Firefox, desempenho em máquina fraca, corrida (Shift) na tela, PDF aberto para conferir o layout, caminho de MP3 de narração.
- **Pendências externas:** modelos GLB (personagens, clínica, equipamentos), voz neural, site e contato da Intelite, vídeos do Mini PC, back-end e simulação de vários pacientes.

## Pendências tratadas depois da revisão final
- **PDF:** gerado com uma jornada de teste e conferido pelo conteúdo (2 páginas, acentos corretos, indicadores, etapas, análise e linha do tempo). Achado: os indicadores quebravam no meio de um valor; agora saem um por linha. Layout visual do PDF (renderizado como imagem) ainda não foi conferido por falta de leitor de PDF.
- **Caminho de MP3:** testado de ponta a ponta com um arquivo de teste gerado com a voz do Windows (Microsoft Maria, não neural): o jogo consultou o `manifest.json`, carregou `/audio/narracao/senha.mp3` (8,4 s) e reproduziu. O arquivo de teste foi removido e o manifesto voltou a `[]`, para continuar usando a voz do navegador até haver MP3 neurais.
- **Corrida (Shift):** vista na tela (passada longa, joelhos e braços balançando); o personagem se desloca mais rápido.
- **Lint:** avisos reduzidos de 13 para 6 (textura do piso agora determinística; efeitos sem `setState` síncrono). Os 6 restantes são padrões do Three/R3F (mutar a câmera e texturas, ler ref no render).
- **Ainda dependem de você:** modelos GLB, voz neural, vídeos do Mini PC, back-end, e testes em celular físico, Safari e Firefox.

## Sites na tela de créditos
Fornecidos pela Intelite: https://intelite.com.br/ e https://atendimentointeligente.com.br/ (links com `target=_blank` e `rel=noopener noreferrer`; verificados no DOM). Contatos fornecidos: telefone (83) 3512-5222 e e-mail intelitetecnologia@gmail.com (links `tel:` e `mailto:`).

## Tela inicial gamer com cena externa da clínica (`src/modules/imersao/ui/TitleScreen.tsx`, `src/modules/imersao/game/IntroScene.tsx`)
Fundo 3D procedural da fachada da clínica em bairro estilo EUA, de dia: prédio moderno com cortina de vidro, marquise com LED, placa com a logo, painéis solares; estacionamento com vagas, vagas azuis, carregadores de carros elétricos, carros estacionados e carros passando na rua (faixa amarela dupla); calçada, canteiros com flores, árvores, postes, placa STOP, hidrante, caixa de correio, bancos, bandeira ao vento e monumento com a logo; pessoas caminhando e conversando; pássaros voando; nuvens; câmera orbitando devagar (parada com "reduzir movimento"). Menu em estilo de jogo: título grande com brilho, botão com brilho animado, atalho ENTER, chips das etapas, moldura de HUD e indicador de carregamento. Layout retrato ajustado para celular.
Verificado no navegador em 1024×768, 1600×800 e 375×812. Pendente: desempenho em notebook fraco/celular físico.

## Carregador de modelos GLB (`src/modules/imersao/game/CharacterView.tsx`, `src/modules/imersao/game/models.ts`)
O jogo carrega GLB de `public/models/manifest.json` (hoje vazio) e usa o procedural como reserva. Escolha automática de animações (idle/walk/run/sit) por nome ou palavra-chave, transição suave e queda para animações vizinhas. Testado com um GLB sintético (caixa com 4 animações): carregou, substituiu o personagem, animou e acompanhou o jogador; o teste revelou e corrigiu um erro de `uncacheRoot` com StrictMode. Guia em `public/imersao/models/README.md`. Nenhum modelo realista foi adotado (pacotes livres encontrados não serviam).

## Tela inicial v2 (João Pessoa, PB)
- Cena externa em perspectiva diagonal e elevada, mostrando o telhado com a **usina solar**: 48 painéis (instanciados) com a marca "Intelite Solar" nas células e um carport solar sobre vagas do estacionamento. A logo da Intelite Energia Solar (enviada pela equipe, `public/logo-intelite-solar.png`) aparece em cada painel; verificada de perto no navegador. Se o arquivo faltar, os painéis desenham uma marca de reserva. Correção feita na revisão: os painéis estavam inclinados para o lado errado (de costas para a câmera) e agora ficam voltados para a frente.
- Ambiente litorâneo: faixa de areia, mar com espuma em movimento, guarda-sóis, jangada ao longe e coqueiros balançando (além de árvores frondosas). Bandeiras do **Brasil** e da **Paraíba** (preta 1/3 na haste, vermelha com "NEGO") ao vento. Carros circulando, pessoas caminhando, poucos pássaros, nuvens, carregadores de carro elétrico.
- Camada de overlay escuro sobre a cena, com desfoque leve, para o texto ser o primeiro plano. Layout retrato para celular.
- Interface: logo da Intelite **animada** (órbitas girando com brilho ao redor do ícone, faixa de brilho passando pelo nome, no estilo das órbitas do projeto "Atualização"); selo "IMERSÃO"; logo do Atendimento Inteligente no lugar do título em texto; botão "INICIAR" estilo gamer (formato em seta, neon pulsante, linhas de varredura, faixa de brilho; no hover cresce e treme o texto; no clique, flash branco e transição); removidos os chips de etapas.
- Sons de interface sintetizados (sem arquivos): blip ao passar o mouse e "power-up" ao clicar.
- **Música de fundo** alegre gerada em tempo real (Sol maior, marimba arpejada, baixo, chocalho, ~100 BPM), com controle de volume e mudo na tela inicial e no menu de pausa; liga no primeiro clique/tecla (regra dos navegadores). Medida com analisador de áudio: gera sinal. Não foi ouvida por mim.
- Texto "IMERSÃO": interpretei "IMESÃO" como erro de digitação de "IMERSÃO".

## Ajustes da tela inicial (feedback)
- Overlay voltou ao estilo anterior: só um degradê escuro à esquerda e embaixo, sem camada uniforme nem desfoque; o cenário aparece claro e nítido.
- Logo da Intelite Solar só no carport do estacionamento; os painéis do telhado são azuis lisos.
- Logo da Intelite: removidas as órbitas giratórias (duplicavam o anel do ícone); fica a logo estática com brilho pulsante no ícone e faixa de brilho no nome.
- Logo do Atendimento Inteligente: reduzida para ~340 px e ampliada 4× com filtro Lanczos + nitidez (`logo-atendimento-inteligente@4x.png`), pois o arquivo original só tem 298×76 px. Para qualidade de vetor, enviar o SVG ou um PNG maior da logo.

## Ajustes da tela inicial (rodada 3)
- Pássaros reduzidos de 6 para 3 (1 no celular) e 20% menores.
- Falésias coloridas (camadas laranja e areia, topo verde) junto à praia e montanhas/morros ao fundo, no horizonte à direita.
- Painel de áudio único no canto superior direito (todas as telas): **Música** e **Narração** lado a lado, cada um com seu botão de mudo e seu volume, além de legendas (CC) e "Pular fala". Removido o controle de música separado da tela inicial; o menu de pausa continua com os dois volumes.
- Painéis solares do telhado agora ficam planos (sem inclinação), apoiados na laje.

- Falésias afastadas, menores e com cores mais suaves, só no canto direito do horizonte (x 222–284, z -96 a -110), em vez de perto da praia; praia e mar alargados para alcançá-las. As montanhas ao fundo foram mantidas.

- Falésias removidas (não aprovadas). As montanhas foram movidas para o lado direito do horizonte, sobre uma faixa de terra, e a esquerda/centro do horizonte ficam só com o mar.

- Linha da praia e do mar corrigida: o mar, a areia, a espuma e o gramado eram planos de tamanho limitado e suas bordas apareciam como "entradas" triangulares na água. Agora são enormes (4000 m) e a câmera enxerga até 3000 m, então a orla segue reta até o horizonte.

## Visual único estilo Minecraft (sem variações de gráfico)
Decisão: um só visual em todo o projeto — blocos quadrados com texturas pixel art de 16×16, como o Minecraft. Sem seletor de qualidade/estilo.
- **Como o Minecraft desenha (pesquisado):** texturas pixel art 16×16 ampliadas com filtro *nearest* (sem suavizar), cada bloco com textura por face (ex.: grama em cima, terra embaixo), brilho fixo por direção da face em vez de luz dinâmica, sombreamento/oclusão ambiental por vértice e personagens montados de caixas (cabeça 8×8×8, tronco 8×12×4, braços e pernas 4×12×4 pixels). Os multiplicadores exatos de brilho por face (≈ topo 100%, lados 80/60%, base 50%) não foram confirmados na pesquisa; usei valores próprios próximos (topo 1,0 · frente/trás 0,86 · laterais 0,72 · base 0,55).
- **Biblioteca `src/modules/imersao/voxel/`:** `textures.ts` gera por código 22 texturas (grama, terra, pedra, areia, tábua, tronco, folhas com furos, vidro, concreto, painel, piso de azulejo, asfalto, tijolo, painel solar, água, metal, nuvem, lã…) com paleta de poucos tons e ruído, filtro nearest e mipmaps ao longe; `Vox.tsx` é o bloco: caixa com textura repetida a cada metro (1 pixel = 6,25 cm), cor multiplicada à textura (as neutras viram "lã"/concreto coloridos) e brilho por face. **Sem luzes nem sombras em tempo real** (material básico): roda igual e leve em qualquer aparelho; sombras "blob" quadradas sob entidades.
- **Personagens** (`BlockyCharacter.tsx`): skin em pixel art gerada por código para cada parte (rosto 8×8 com olhos, boca, nariz, óculos, bigode, cabelo por estilo; camisa com gola/cinto/botões do jaleco; calça e sapatos), braços finos para as silhuetas femininas, rig simples (pernas e braços balançam, cabeça olha ao redor, sentado com as pernas à frente). Mesmo personagem para jogador, NPCs e pessoas da abertura. O personagem arredondado antigo foi removido.
- **Cenário:** abertura (clínica, usina solar, estacionamento, rua, árvores de troncos e folhas em blocos, coqueiros, praia, mar animado, montanhas em degraus, nuvens, avião, bandeiras BR e PB em pixel art) e clínica do jogo (piso de azulejo, paredes, vidros, balcão, cadeiras, maca, armários, totem, painel) refeitos com `Vox`.
- **Interface:** fontes pixel empacotadas (VT323 no texto, Press Start 2P nos títulos, via `@fontsource`, licença OFL, funcionam offline), cantos retos em tudo, painéis com borda grossa e sombra dura, botões com relevo em degrau, botão INICIAR em estilo 8 bits. O painel do gestor continua com gráficos comuns (Recharts), mas com as fontes e cantos do tema.
- **Como adicionar blocos/texturas:** incluir um nome em `TexName` e uma função de desenho em `DRAW` (`textures.ts`), depois usar `<Vox t="nome" />`.
- Mantido: carregador de modelos GLB opcional (`public/models`); se um dia houver GLB, ele substitui o personagem em blocos, o que quebraria o visual único.
- Não verificado: desempenho em celular físico/notebook fraco com a cena nova, aparência em Safari/Firefox, e o avião de perto.

## Rodada de ajustes da clínica (salas, guichês, JL, TV no teto, senha)
- **Salas fechadas**: Consultório 02 (x −12..−8,6; z −8..−2,6) e Sala de exames (x 8,4..12; z 1,6..6,4) têm paredes até o teto (`src/modules/imersao/game/Rooms.tsx`), com porta larga (1,8 m × 2,4 m) e placa. A parede voltada para a câmera tem faixa de vidro no alto para o jogador continuar enxergando. Colisões e teste de alcance a pé atualizados em `world.ts`.
- **Recepção com 2 guichês**: placas penduradas "GUICHÊ 1/2", divisória de vidro, 2 monitores e 2 atendentes. A senha do jogador é chamada no guichê 1.
- **Técnico JL (Intelite)** ao lado do painel: cumprimenta ("Oi, meu nome é JL, sou técnico da Intelite. No que posso ajudar?") e abre uma conversa com perguntas e respostas (`src/modules/imersao/ui/TechUI.tsx`).
- **TV do painel no teto** (`src/modules/imersao/game/CeilingTv.tsx`): suporte preso ao teto, tela voltada para as cadeiras, com o layout do painel real (vídeo à esquerda, faixa de chamadas, logo/versão, data/hora, serviço, SENHA e GUICHÊ). A senha pisca a cada chamada.
- **Senha física**: ao emitir, a senha impressa fica na bandeja do totem (contorno amarelo) até o jogador pegar com **E**; depois aparece o cartão da senha no canto da tela, que mostra o guichê quando chamada. Quando a senha do jogador é chamada, a tela do totem mostra a chamada (`src/modules/imersao/game/callInfo.ts`).
- **Pendente (depende do Mini PC)**: o texto falado, o som e a animação exata da chamada e da tela do totem são aproximações até capturar o app real. Para isso o aparelho precisa estar acessível por `adb`; antes de abrir o app, cadastrar o MAC do dispositivo.

## Reorganização da clínica, tela inicial v3 e voz
- **Nova planta**: totem perto da entrada (placa "AUTOATENDIMENTO" na parede); sala de exames ao lado do consultório (lado oeste, portas largas para o corredor); banheiro acessível no canto nordeste; cantinho do café (aparador com café, água, copos, açúcar e biscoitos; interação com E); saída aberta na parede leste, bem visível. Planta e colisões em `src/modules/imersao/game/world.ts` (`rooms`), paredes em `Rooms.tsx`; o teste de alcance a pé cobre os novos pontos.
- **JL anda pelo ambiente** (rota própria; para e cumprimenta quando o jogador chega perto; o ponto de interação acompanha o JL).
- **Tela inicial v3** (`TitleDiorama.tsx`): sem árvores nem trânsito. A maquete da clínica em corte (reaproveita a cena real do jogo) gira devagar sobre uma ilha flutuante de blocos, com o menu num painel e a jornada resumida (Totem → Gestor). Cena pequena = bem mais leve que a vista externa anterior (`IntroScene.tsx` ficou sem uso).
- **Voz**: o navegador escolhe preferencialmente voz pt-BR feminina e natural (Francisca/Thalita/Google etc.), com ritmo e tom mais vivos. Para voz realmente neural basta colocar MP3 em `public/imersao/audio/narracao/` e listar em `manifest.json`.
- **Narração neural gerada**: 13 MP3 (voz `pt-BR-FranciscaNeural`, Microsoft Edge TTS) em `public/imersao/audio/narracao/`, listados em `public/imersao/audio/manifest.json`. Para regerar após editar `narrationTexts.ts`, use o mesmo script (edge-tts, uma voz por chave). O anúncio das chamadas de senha continua com a voz do navegador (texto dinâmico).
- **Totem de frente para a entrada** (x 4,6; z 4,0; girado para a porta), com placa pendurada "AUTOATENDIMENTO"; o jogador começa a poucos passos dele (câmera pode chegar mais perto da parede sul).
- **Seta de próximo destino** (`src/modules/imersao/game/NextArrow.tsx`): seta amarela flutuante com marca no chão sobre o próximo local (totem → espera → recepção → consultório → exames → saída), calculada pelo estado da jornada e pela chamada ativa; some enquanto há janela aberta.
- **Portas e paredes maciças**: consultório, sala de exames e banheiro têm paredes sem vidro e portas de madeira com dobradiça que abrem para fora quando o jogador se aproxima (`Rooms.tsx`). Enquanto o jogador (ou a câmera) está dentro da sala, as paredes ficam baixas (corte), para a câmera nunca ser bloqueada.
- **Aviso de interação**: tecla **E** grande (amarela, pulando) com o nome do local ao lado (`App.tsx`).
- **Pronúncia**: a voz fala "Intélite" (texto enviado à voz com acento; legendas inalteradas). MP3 regerados; no script de geração e em `narration.ts` (`forSpeech`).
- **Técnico JL**: camisa cinza escuro com a logo da Intelite (anel branco com núcleo azul) no peito esquerdo (`logo` em `characters.ts`, desenhada na textura em `BlockyCharacter.tsx`).
- **Sentar e aguardar**: na ponta da fileira de cadeiras (E → "Sentar na cadeira"; E ou andar levanta). Só dá para sentar depois de pegar a senha. Todas as chamadas (recepção, consultório, exames/complementar) só acontecem depois que o jogador está sentado e aguarda alguns segundos; se levantar antes, a chamada espera ele sentar de novo (`sit`/`pendingCall` em `store.ts`). Testes atualizados (25).
- **Totem com preferencial**: a tela do totem agora segue a captura real: cartão D (Atendimento Médico) e cartão E (Médico Preferencial) com os 4 ícones (idoso, cadeirante, gestante, adulto com criança), QR "Pegue a senha pelo celular", idiomas e logos (`TotemUI.tsx`). A senha E é emitida e chamada como a D.
- **JL**: camisa cinza mais clara com patch azul-marinho da logo Intelite no peito esquerdo.
- **Voz do painel**: bip → "Senha D 3" → pausa → "Guichê 1", devagar (−18%), com a voz neural (MP3 `senha-<código>` para D/E/X 1–40 e `local-<setor>`). A orientação ("Dirija-se à recepção…") passou para a NARRAÇÃO, falada depois (`dirija-<setor>`). Sem MP3, cai na voz do navegador (`announceCall` em `narration.ts`).
- **Vídeo da campanha Intelite no painel**: a TV do teto reproduz em loop (sem som) o vídeo institucional, desenhado na área de vídeo do layout do painel (`CeilingTv.tsx`). Fonte: arquivo `1794318901221_Inteliite.mp4` (1080p, 30 MB, 46 s) do link fornecido; no jogo usa-se uma versão 540p sem áudio de 3,6 MB em `public/imersao/media/campanha-intelite.mp4` (o original ficou fora do projeto). Se o autoplay for bloqueado, o vídeo inicia no primeiro clique/tecla.
- **Atendentes chamam as senhas**: depois que o jogador senta, os atendentes chamam primeiro as senhas à frente (ex.: D1 no guichê 1, D2 no guichê 2, a cada 7 s, com bip e voz, balão do atendente "Senha D1, guichê 1!" e reação dos pacientes), e só então a senha do jogador. Chamadas de outros pacientes aparecem no painel e no histórico, mas não geram eventos da jornada (`aheadCall` em `store.ts`). Voz `local-recepcao2` (Guichê 2) gerada. Testes atualizados.

## Correções e limpeza (rodada de otimização)
- **Bug: preso na cadeira** — ao levantar com E o jogador continuava dentro do colisor da cadeira. Agora, ao levantar (E ou qualquer movimento), ele volta para a frente da cadeira. Teste novo garante que o ponto de saída é livre e alcançável.
- **Bug: personagem andando sozinho ao iniciar** — teclas "presas" de uma partida anterior (tecla solta enquanto o jogo não escutava). A entrada agora é zerada ao iniciar, ao sair e ao perder o foco da janela. Segurar E não alterna mais sentar/levantar (ignora repetição). Setas do teclado também movem o personagem.
- **Removido (obsoleto)**: cena externa da abertura (`IntroScene.tsx`, ~640 linhas), carregador de modelos GLB (`CharacterView.tsx`, `models.ts`, `public/models`, testes), imagens não usadas (`Totem.png`, `logo-intelite-solar.png`) e a dependência `framer-motion`. As seções antigas acima sobre GLB e tela inicial externa descrevem o que foi removido.
- **Build**: `emptyOutDir` ligado (a pasta `dist` acumulava versões antigas: 65 MB → 11 MB). Pacote principal ~36 KB gz; `three` 361 KB gz; PDF e painel do gestor carregam sob demanda. Mídia: áudio 3,4 MB + vídeo 3,6 MB.
- **Prefixos das senhas**: comum = **A**, preferencial = **P**, exames = X (antes D/E). Cartões do totem (modal e tela 3D) e MP3 das chamadas (`senha-A1..40`, `senha-P1..40`) atualizados.
- **Chamada com o nome do paciente**: depois que a recepção coleta o nome, as chamadas seguintes (consultório, exames, complementar) dizem: "João" → "Senha P2" → "Consultório 2", com o mesmo bip e voz neural; o painel mostra o nome sobre o número da senha. Nomes comuns têm MP3 neural (`nome-<nome>`, ~130 nomes); nome fora da lista cai na voz do navegador. A primeira chamada (recepção) continua sem nome.

## Revisão de ponta a ponta (validação)
- **Automático**: `tsc` limpo, 24 testes (núcleo, jornada, store, pausa, mundo/colisões, máscara de telefone), build ok (dist ~14 MB com áudio/vídeo; código principal ~37 KB gz).
- **No navegador (1280×720)**: título → intro narrada → seleção → jogo → totem (A/P) → senha na bandeja → sentar → chamadas A1/A2 e da senha → recepção (máscara de telefone) → chamada com nome → consultório (decisão) → exames → retorno → alta → saída → fim → painel do gestor. Sem erros no console.
- **Corrigido na revisão**: balões dos NPCs agora são 3D (o `Html` do drei gerava erros de desmontagem ao trocar de tela); maquete da tela inicial ajusta zoom/posição à largura da janela; título da seleção não colide com o painel de áudio; totem modal cabe em janelas pequenas; aviso "E" acima das legendas; cartão da senha só mostra o local enquanto a chamada está ativa; spawn mais afastado da parede; seta de destino oculta na maquete; mais ~80 nomes com voz neural (≈210 no total).
- **Não validado**: celular físico, Safari/Firefox, geração do PDF (função existente, não exercitada nesta rodada), voz neural ouvida (só verificada a seleção dos arquivos), Mini PC.
