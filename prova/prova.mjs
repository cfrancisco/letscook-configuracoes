import { chromium } from "playwright-core";
import { readFileSync, existsSync, writeFileSync } from "node:fs";
const SITE = process.env.GITHUB_WORKSPACE + "/site/", URL0 = "https://cfrancisco.github.io/letscook-configuracoes/";
const TIPOS = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json", webp: "image/webp", woff2: "font/woff2", ttf: "font/ttf" };
let falhas = 0; const parte = process.argv[2];
const igual = (o, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) falhas++; console.log(ok ? "ok  " : "FALHA", o, ok ? "" : JSON.stringify(a) + " != " + JSON.stringify(b)); };
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--mute-audio"] });
for (const [tela, viewport] of [["computador", { width: 1440, height: 900 }], ["celular", { width: 390, height: 844 }]]) { if (tela !== parte && !(parte === "jogo" && tela === "computador")) continue;
  console.log("==", tela);
  const context = await browser.newContext({ viewport, hasTouch: tela === "celular", locale: "pt-BR", timezoneId: "America/Sao_Paulo", acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"] });
  await context.route(URL0 + "**", (r) => { const f = new URL(r.request().url()).pathname.replace("/letscook-configuracoes/", "") || "index.html"; return existsSync(SITE + f) ? r.fulfill({ body: readFileSync(SITE + f), contentType: TIPOS[f.split(".").pop()] }) : r.fulfill({ status: 404 }); });
  // Le a lista de verdade; nada e escrito no servidor.
  await context.route("https://letscook.francisco-a-cabelo.workers.dev/**", (r) => r.request().method() === "GET" ? r.continue()
    : r.fulfill({ status: 201, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "https://cfrancisco.github.io", "Access-Control-Allow-Headers": "*" }, body: JSON.stringify({ name: "configuracao-prova-1" }) }));
  const p = await context.newPage(); let conversa = "accept";
  p.on("pageerror", (e) => { falhas++; console.log("ERRO", e.message); }); p.on("console", (m) => { if (m.type() === "error") console.log("console", m.text()); });
  p.on("dialog", (d) => { console.log("DIALOGO", d.message()); d[conversa](); });
  const foto = async (n, cheia = true) => { await p.screenshot({ path: `/tmp/out/${tela}-${n}.png`, fullPage: cheia }); };
  const ir = async (sel, at) => { await p.click(sel); await p.waitForFunction((at) => document.body.dataset.at === at, at); };
  const visiveis = () => p.evaluate(() => [...document.querySelectorAll("main h2, aside")].filter((n) => n.checkVisibility()).map((n) => n.tagName === "ASIDE" ? "ASIDE" : n.innerText.replace(/\s+/g, " ")));
  const larga = async (o) => igual("sem rolagem lateral em " + o, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  const copiado = () => p.evaluate(() => navigator.clipboard.readText());
  await p.goto(URL0); await p.waitForFunction(() => document.querySelector("#published").options.length >= 2);
  igual("entrada", await visiveis(), ["O que você quer fazer?"]); await larga("entrada"); await foto("1-entrada");
  // Caminho 1
  await p.keyboard.press("Tab"); await p.keyboard.press("Enter"); await p.waitForFunction(() => document.body.dataset.at === "pronta");
  igual("caminho 1", await visiveis(), ["Pegar link ou testar"]); igual("padrao nao tem link", await p.isVisible("#copy-link"), false);
  await p.selectOption("#published", "configuracao-exemplo-1"); await p.click("#copy-link"); igual("link participante", await copiado(), "https://cfrancisco.github.io/LetCook/?config=configuracao-exemplo-1");
  await p.click("#copy-test-link"); igual("link teste", await copiado(), "https://cfrancisco.github.io/LetCook/?config=configuracao-exemplo-1&teste=1");
  igual("abrir", [await p.getAttribute("#play", "href"), await p.getAttribute("#play-test", "href"), await p.innerText("#play-test")], ["https://cfrancisco.github.io/LetCook/?config=configuracao-exemplo-1", "https://cfrancisco.github.io/LetCook/?config=configuracao-exemplo-1&teste=1", "Testar a publicada"]);
  await p.waitForTimeout(4300); await larga("pronta"); await foto("2-pegar-link");
  // Voltar pelo navegador e pelo botao
  await p.goBack(); await p.waitForFunction(() => document.body.dataset.at === ""); igual("voltar do navegador", await visiveis(), ["O que você quer fazer?"]);
  await ir(".choice.ready", "pronta"); await ir(".back a", ""); igual("voltar ao comeco", await visiveis(), ["O que você quer fazer?"]);
  // Caminho 2
  await ir(".choice.new", "nova"); igual("caminho 2", await visiveis(), ["Passo 1 Carregar Configuração", "Passo 2 Nome", "Passo 3 Ajudantes", "Passo 4 Mudanças no Ambiente", "Passo 5 Fases", "ASIDE"]);
  igual("topo", await p.evaluate(() => scrollY), 0); igual("partida", await p.innerText("#loaded"), "Padrão do jogo");
  await p.selectOption("#base", "configuracao-exemplo-1"); await p.click("#load-base"); await p.waitForFunction(() => document.querySelector("#loaded").textContent === "configuracao-exemplo-1");
  igual("numero novo", [await p.inputValue("#author"), await p.innerText("#file-name")], ["exemplo", "configuracao-exemplo-2"]); console.log("carregada:", await p.inputValue("#author"), await p.innerText("#file-name"));
  await p.evaluate(() => document.querySelector("figure").scrollIntoView()); await p.waitForFunction(() => { const i = document.querySelector("figure img"); return i.complete && i.naturalWidth; }); await p.waitForTimeout(4300); await p.evaluate(() => scrollTo(0, 0));
  await larga("nova"); await foto("3-criar-nova");
  await p.fill("#author", "Prova");
  igual("negrito", (await p.innerText("#profile-rule")).slice(0, 9) + "|" + (await p.innerText("#profile-rule")).slice(-23), "Perfil = |entre os dois é neutro.");
  // Entrega do cozinheiro: interruptor e coluna
  const col = (c) => p.evaluate((c) => [...document.querySelectorAll(`#phases [data-path$="${c}"]`)].map((n) => n.checked), c);
  const n = Number(await p.inputValue("#phase-count"));
  await p.check("#chef-delivery"); igual("todas as fases, sem o treino", await col("chefDelivery"), [false, ...Array(n).fill(true)]);
  await p.uncheck('[data-path="phases.0.chefDelivery"]'); igual("so algumas", await p.evaluate(() => document.querySelector("#chef-delivery").indeterminate), true);
  await p.click("#chef-delivery"); igual("todas de novo", (await col("chefDelivery")).slice(1).every(Boolean), true);
  await p.check("#lettuce"); igual("alface", (await col(".lettuce")).slice(1).every(Boolean), true);
  await p.fill("#new-assistant", "Maria"); await p.click("#add-assistant"); igual("ajudante novo", await p.locator("#assistants tbody tr").count(), 6);
  await p.fill("#phase-count", "3"); await p.keyboard.press("Tab"); igual("3 fases", await p.locator("#phases tbody tr").count(), 5);
  console.log("conferencia:", (await p.innerText("#checks")).replace(/\n/g, " | "));
  const problema = p.locator("#checks .problems button").first(); if (await problema.count()) { await problema.click(); console.log("foco:", await p.evaluate(() => document.activeElement.dataset.path ?? document.activeElement.id)); }
  const jogos = { Ana: 1, Breno: 1, Carlos: 1, Danilo: 0, Eva: 0 }; for (const [a, v] of Object.entries(jogos)) await p.fill(`[data-path="gamesPerAssistant.${a}"]`, String(v)); await p.keyboard.press("Tab");
  igual("nada a corrigir", await p.locator("#checks .problems").count(), 0);
  for (const s of ["base", "name", "assistants", "options", "phases"]) await p.locator(`section[aria-labelledby=${s}-title]`).screenshot({ path: `/tmp/out/${tela}-passo-${s}.png` });
  await p.locator("aside").screenshot({ path: `/tmp/out/${tela}-resumo.png` });
  // Ir e voltar nao perde o que foi escrito
  await ir(".back a", ""); await ir(".choice.new", "nova"); igual("nao perde", await p.innerText("#file-name"), "configuracao-prova-1");
  // Baixar e abrir
  const [d] = await Promise.all([p.waitForEvent("download"), p.click("#download")]); await d.saveAs("/tmp/run/b.json"); const b = JSON.parse(readFileSync("/tmp/run/b.json")); igual("arquivo", [b.studyCode, b.configVersion, b.phases.length, b.phases.every((f) => f.chefDelivery && f.lettuce), b.training.chefDelivery], ["prova", 1, 3, true, false]);
  await p.click("#restart"); igual("recomecar", [await p.innerText("#loaded"), await p.innerText("#file-name")], ["Padrão do jogo", "sem nome"]);
  await p.setInputFiles("#open-file", "/tmp/run/b.json"); await p.waitForFunction(() => document.querySelector("#loaded").textContent === "b.json"); igual("aberto", await p.innerText("#file-name"), "configuracao-prova-1"); igual("aberto com o balcao", await p.isChecked("#chef-delivery"), true);
  writeFileSync("/tmp/run/ruim.json", '{"schemaVersion":1}'); await p.setInputFiles("#open-file", "/tmp/run/ruim.json"); await p.waitForSelector("#file-problems:not([hidden])"); console.log("arquivo ruim:", (await p.innerText("#file-problems")).slice(0, 80));
  // Rascunho no jogo publicado
  if (parte === "jogo") {
  const [jogo] = await Promise.all([context.waitForEvent("page"), p.click("#test-draft")]); igual("abre o rascunho", jogo.url(), "https://cfrancisco.github.io/LetCook/?config=rascunho");
  const linhas = []; jogo.on("console", (m) => linhas.push(m.text().split("\n")[0])); const fim = Date.now() + 240000; while (Date.now() < fim && !linhas.some((l) => l.includes("[Protocol]"))) await jogo.waitForTimeout(300);
  await jogo.waitForTimeout(9000); console.log("JOGO", linhas.filter((l) => l.includes("[Protocol]")).join(" | ").slice(0, 400)); if (tela === "computador") await jogo.screenshot({ path: "/tmp/out/jogo-com-o-rascunho.png", timeout: 60000 }); await jogo.close(); }
  // Publicar, com a resposta do servidor imitada
  await p.click("#publish"); await p.fill("#password", "imitada"); await p.click("#publish-confirm"); await p.waitForSelector("#publish-done:not([hidden])"); await foto("4-publicada", false); await p.click("#done-copy"); igual("link da publicada", await copiado(), "https://cfrancisco.github.io/LetCook/?config=configuracao-prova-1");
  await p.click("#done-close"); await ir(".back a", ""); await ir(".choice.ready", "pronta"); igual("na lista", await p.inputValue("#published"), "configuracao-prova-1");
  await ir(".back a", ""); await ir(".choice.new", "nova"); await p.selectOption("#base", ""); igual("escolher na lista nao muda nada", await p.innerText("#file-name"), "configuracao-prova-1");
  await p.fill('[data-path="phases.0.chefSpeed"]', "5"); igual("mudar a publicada pede o 2", await p.innerText("#file-name"), "configuracao-prova-2");
  await context.close();
}
console.log("FALHAS", falhas); await browser.close(); process.exit(0);
