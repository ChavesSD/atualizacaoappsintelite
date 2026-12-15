/**
 * Plugin do PostCSS (usado por postcss.config.mjs), aplicado só ao arquivo imersao.css:
 *  1. Escala as unidades rem por 21/16: o jogo foi desenhado com html{font-size:21px} e o html do SuportHub não pode mudar.
 *     Só mexe em declarações (media queries ficam como estão).
 *  2. Escopa os seletores gerados pelo Tailwind (utilidades) sob `.imersao-root`, para que classes como .flex, .hidden ou
 *     .grid não vazem para o hub (o Next mantém a folha de estilo carregada depois de navegar de volta ao site).
 */
const FATOR = 21 / 16;
const RAIZ = ".imersao-root";

module.exports = () => ({
  postcssPlugin: "escala-rem-imersao",
  Once(root) {
    const arquivo = (root.source && root.source.input && root.source.input.file) || "";
    if (!/imersao\.css$/.test(arquivo)) return;

    root.walkDecls((decl) => {
      if (!decl.value.includes("rem")) return;
      decl.value = decl.value.replace(/(-?\d*\.?\d+)rem\b/g, (_, n) => `${+(parseFloat(n) * FATOR).toFixed(5)}rem`);
    });

    root.walkRules((rule) => {
      // não mexe em quadros de @keyframes, @property, @font-face
      let p = rule.parent;
      while (p && p.type !== "root") {
        if (p.type === "atrule" && /^(-\w+-)?(keyframes|property|font-face)$/.test(p.name)) return;
        p = p.parent;
      }
      rule.selectors = rule.selectors.map((s) => {
        const t = s.trim();
        if (t.startsWith(RAIZ)) return t; // já escopado (nosso próprio CSS)
        if (t === ":root" || t === ":host") return t; // variáveis do tema (só custom properties)
        return `${RAIZ} ${t}`;
      });
    });
  },
});
module.exports.postcss = true;
