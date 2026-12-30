// Testes do large-html.js: URLs data: grandes demais para um <iframe> (v1.3.1).
//   node --test tests/*.test.js
"use strict";
const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const { resolveObjectURL } = require("node:buffer");
const { LIMITE, lerDataUrl, trocarGrandes } = require("../_extensions/slide-editor/large-html.js");

const iframe = (attrs) => ({ attrs, getAttribute(k) { return this.attrs[k] ?? null; }, setAttribute(k, v) { this.attrs[k] = v; } });
const pagina = (...lista) => ({ querySelectorAll: (s) => (s === "iframe" ? lista : []) });
const HTML = "<!doctype html><p>Relação de preços: 100% #1</p>";
const grande = HTML + "<!--" + "x".repeat(LIMITE) + "-->";

describe("lerDataUrl", () => {
  test("texto com %: acentos, % e # voltam iguais, com charset", () => {
    assert.deepEqual(lerDataUrl("data:text/html," + encodeURIComponent(HTML)), { tipo: "text/html;charset=utf-8", dados: HTML });
    assert.equal(lerDataUrl("data:text/html;charset=latin1,x").tipo, "text/html;charset=latin1");
  });
  test("base64: os bytes originais", () => {
    const r = lerDataUrl("data:text/html;base64," + Buffer.from(HTML).toString("base64"));
    assert.equal(r.tipo, "text/html");
    assert.equal(Buffer.from(r.dados).toString("utf8"), HTML);
  });
  test("o que não dá para ler: null", () => {
    assert.equal(lerDataUrl("grafico.html"), null);
    assert.equal(lerDataUrl("data:text/html,%E0%A4%A"), null);
  });
});

describe("trocarGrandes", () => {
  test("só a URL data: grande vira blob:, com o mesmo conteúdo", async () => {
    const pequeno = "data:text/html," + encodeURIComponent(HTML);
    const a = iframe({ src: pequeno }), b = iframe({ src: "data:text/html," + encodeURIComponent(grande) });
    const c = iframe({ src: "grafico.html" }), d = iframe({});
    assert.equal(trocarGrandes(pagina(a, b, c, d)), 1);
    assert.equal(a.attrs.src, pequeno);
    assert.equal(c.attrs.src, "grafico.html");
    assert.deepEqual(d.attrs, {});
    assert.match(b.attrs.src, /^blob:/);
    assert.equal(await resolveObjectURL(b.attrs.src).text(), grande);
  });
  test("data-src (carregamento adiado do Reveal) também", () => {
    const a = iframe({ "data-src": "data:text/html;base64," + Buffer.from(grande).toString("base64") });
    assert.equal(trocarGrandes(pagina(a)), 1);
    assert.match(a.attrs["data-src"], /^blob:/);
  });
  test("URL grande ilegível fica como está", () => {
    const url = "data:text/html,%E0%A4%A" + "x".repeat(LIMITE);
    const a = iframe({ src: url });
    assert.equal(trocarGrandes(pagina(a)), 0);
    assert.equal(a.attrs.src, url);
  });
});
