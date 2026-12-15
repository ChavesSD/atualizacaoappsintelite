/**
 * PostCSS: Tailwind v4 só entra onde um CSS o importa (hoje apenas src/modules/imersao/imersao.css).
 * O CSS do restante do site não usa Tailwind e não é alterado.
 * O segundo plugin ajusta as unidades rem do jogo (que foi desenhado com html{font-size:21px}); veja o próprio arquivo.
 */
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
    "./src/modules/imersao/postcss-escala-rem.cjs": {},
  },
};
export default config;
