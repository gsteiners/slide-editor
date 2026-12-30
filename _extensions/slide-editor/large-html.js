/*
  large-html.js: HTML grande embutido na apresentação.

  Com embed-resources: true, um <iframe src="grafico.html"> vira
  <iframe src="data:text/html,...">, e o Chromium (Edge, Chrome) deixa em
  branco, sem aviso, o iframe cuja URL passa de 2 MB. Aqui a URL data: grande
  vira uma URL blob: com o mesmo conteúdo, que não tem esse limite.

  Não é parte da interface do editor: o slide-editor.lua o põe na página, com
  o editor ligado ou não, só quando o documento tem HTML nos slides.
*/
(function () {
  "use strict";
  // um pouco abaixo do limite do Chromium (2 * 1024 * 1024 caracteres)
  const LIMITE = 2000000;

  // "data:<tipo>[;base64],<dados>" -> { tipo, dados } (texto ou bytes), ou
  // null se não for uma URL data: que dê para ler
  function lerDataUrl(url) {
    const m = /^data:([^,]*),/i.exec(url);
    if (!m) return null;
    const cerquilha = url.indexOf("#");
    const corpo = url.slice(m[0].length, cerquilha < 0 ? undefined : cerquilha);
    const base64 = /;\s*base64\s*$/i.test(m[1]);
    const tipo = m[1].replace(/;\s*base64\s*$/i, "") || "text/plain";
    try {
      if (base64) return { tipo, dados: Uint8Array.from(atob(decodeURIComponent(corpo)), (c) => c.charCodeAt(0)) };
      return { tipo: /charset=/i.test(tipo) ? tipo : tipo + ";charset=utf-8", dados: decodeURIComponent(corpo) };
    } catch (e) {
      return null;
    }
  }

  // devolve quantos iframes foram trocados
  function trocarGrandes(doc) {
    let n = 0;
    doc.querySelectorAll("iframe").forEach((fr) => {
      // data-src: o carregamento adiado do Reveal
      for (const nome of ["src", "data-src"]) {
        const url = fr.getAttribute(nome);
        if (!url || url.length < LIMITE) continue;
        const lido = lerDataUrl(url);
        if (!lido) continue;
        fr.setAttribute(nome, URL.createObjectURL(new Blob([lido.dados], { type: lido.tipo })));
        n++;
      }
    });
    return n;
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { LIMITE, lerDataUrl, trocarGrandes };
  else trocarGrandes(document);
})();
