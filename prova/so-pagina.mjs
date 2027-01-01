import { writeFileSync } from "node:fs";
import { navegador, ligar, preencher, abrirJogo, pronto, PAGINA } from "./pagina.mjs";
const { browser, context, pedidos } = await navegador(1, { width: 1440, height: 1000 });
const p = await context.newPage(); p.on("pageerror", (e) => console.log("ERRO", e.message)); p.on("dialog", (d) => d.accept());
const foto = async (n, alvo = p) => { await alvo.waitForTimeout(600); return alvo.screenshot({ path: "/tmp/out/" + n + ".png" }); };
const botao = () => p.evaluate(() => ({ testar: !document.querySelector("#test-draft").disabled, publicar: !document.querySelector("#publish").disabled, lista: document.querySelector("#play-test").innerText }));
await p.goto(PAGINA); await p.waitForFunction(() => document.querySelector("#published").options.length === 2);
console.log("sem nome, padrao", await botao()); await foto("pagina-sem-nome");
// Sem rascunho neste navegador.
await p.selectOption("#published", "configuracao-exemplo-1"); console.log("escolhida", await botao());
await preencher(p, "Adriana"); console.log("com nome", await botao()); await p.evaluate(() => scrollTo(0, 0)); await foto("pagina");
await p.fill('[data-path="phases.0.chefSpeed"]', "0"); await p.keyboard.press("Tab"); console.log("com problema", await botao()); await p.evaluate(() => scrollTo(0, 0)); await foto("pagina-com-problema");
await p.fill('[data-path="phases.0.chefSpeed"]', "6"); await p.keyboard.press("Tab");
await p.setViewportSize({ width: 390, height: 844 }); await p.locator("#test-draft").scrollIntoViewIfNeeded(); await foto("pagina-celular"); await p.setViewportSize({ width: 1440, height: 1000 });
const [n] = await Promise.all([context.waitForEvent("page"), p.click("#test-draft")]); console.log("ABRIU", n.url()); console.log(await p.evaluate(() => localStorage["letscook-rascunho"].slice(0, 160))); await browser.close(); process.exit(0);
