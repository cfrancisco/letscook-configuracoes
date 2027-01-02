// Joga a versao publicada pelos dois caminhos de teste, com o servidor de verdade.
import { readFileSync } from "node:fs";
import { navegador, ligar } from "./jogo.mjs"; import { jogar } from "./partida.mjs"; import { preencher } from "./pagina.mjs";
const caminho = process.argv[2]; const { browser, context, pedidos } = await navegador(0.5);
const p = await context.newPage(); await p.goto("https://cfrancisco.github.io/letscook-configuracoes/"); await p.waitForFunction(() => document.querySelector("#published").options.length >= 2);
let botao = "#test-draft";
if (caminho === "rascunho") await preencher(p, "Prova do botao"); else { await p.selectOption("#published", "configuracao-exemplo-1"); botao = "#play-test"; }
console.log("BOTAO", await p.locator(botao).innerText());
const [nova] = await Promise.all([context.waitForEvent("page"), p.click(botao)]); console.log("ABRIU", nova.url());
const g = ligar(browser, nova, caminho); await g.log("[Protocol]", 240000); await g.espera(9000);
console.log(g.linhas.filter((l) => l.includes("[Protocol]")).join(" | "), "versao", await nova.evaluate(() => document.documentElement.innerHTML.match(/productVersion: "(.*?)"/)?.[1])); await g.foto("inicio");
await jogar(g, caminho, { ajudantes: ["Ana", "Ana", "Breno"] }).catch((e) => console.log("ERRO", e.message));
for (const f of g.arquivos) { const t = readFileSync(f, "utf8"); if (!f.endsWith("_config.json")) { console.log("CSV linhas", t.trim().split("\n").length); continue; }
  const c = JSON.parse(t); console.log("CONFIG", JSON.stringify({ sessionId: c.sessionId, participantCode: c.participantCode, nome: c.studyCode + "-" + c.configVersion, test: c.test, complete: c.complete, linkConfig: c.linkConfig, versao: c.gameVersion, jogadas: c.played.map((f) => [f.level, f.chefSpeed, f.end.seconds, f.assistant?.name]) })); }
console.log("PAGINA E SERVIDOR", pedidos.join(", ")); process.exit(0);
