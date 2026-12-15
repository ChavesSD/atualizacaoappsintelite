# downloads/ — arquivos servidos pelo aplicativo

Não são código: são os arquivos que as APIs entregam aos clientes. Entram na imagem do deploy.

| Arquivo | Servido por | Observação |
|---|---|---|
| `ai-hibrido-<versão>.apk` | `/api/download` (com retomada por `Range`) | Só uma versão fica aqui: a mais nova. O nome da versão aparece para o cliente. Versões antigas ficam fora do repositório. |
| `videos/<nome>.mp4`, `.vtt`, `.jpg`, `.json` | `/api/atualizacao/videos/<nome>.mp4` etc. | Vídeo, legenda, capa e capítulos. Só `tutorial` e os nomes listados em `src/modules/atualizacao/lib/videos.ts` são servidos (lista fechada, bloqueia caminhos arbitrários). |

Para trocar o APK: apague o antigo, copie o novo com o mesmo padrão de nome e confira em `/atualizacao` (o teste e2e "download do aplicativo" valida).
Para refazer os vídeos: veja `tools/video-atualizacao/README.md` e copie o resultado para `videos/`.
