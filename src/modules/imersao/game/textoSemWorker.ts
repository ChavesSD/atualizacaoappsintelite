import { configureTextBuilder } from 'troika-three-text'

/**
 * Textos 3D (<Text> do drei, via troika-three-text) adaptados à política de segurança (CSP) do SuportHub:
 *  - `script-src` não permite `blob:`, e o troika cria o worker de tipografia a partir de um blob. Sem worker ele compõe
 *    o texto na thread principal (um pouco mais lento na primeira vez que cada texto aparece, mas funciona).
 *  - `connect-src` só permite o próprio site, e por padrão o troika baixa a fonte padrão (e fontes de reserva por Unicode)
 *    de um CDN. A fonte padrão agora é a VT323 (a mesma do tema do jogo), servida de /imersao/fonts, que cobre todos os
 *    textos do jogo (português com acentos), então nada é buscado fora.
 */
configureTextBuilder({ useWorker: false, defaultFontURL: '/imersao/fonts/vt323-latin-400-normal.woff' })
