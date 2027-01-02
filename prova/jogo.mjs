import { chromium } from "playwright-core";
import { appendFileSync } from "node:fs";
export async function abrir(config, nome) {
  const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--mute-audio"] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: 0.5, acceptDownloads: true });
  // Relogio do jogo: em __passo nulo anda com o real; com __passo = 100, cada quadro vale 100 ms, para andar na medida certa mesmo devagar.
  await context.addInitScript(() => { const real = performance.now.bind(performance); let vt = real(), ult = real(), visto = -1; window.__passo = null; window.__quadros = 0;
    const agora = () => (window.__passo ? vt : vt + real() - ult);
    performance.now = agora; const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => raf((ts) => { if (ts !== visto) { visto = ts; const r = real(); vt += window.__passo ?? r - ult; ult = r; window.__quadros++; } cb(vt); }); });
  const page = await context.newPage(); const linhas = []; const t0 = Date.now(); const arquivos = [];
  page.on("dialog", (d) => { console.log("DIALOGO", d.message().slice(0, 500)); d.dismiss(); });
  page.on("pageerror", (e) => console.log("ERRO", e.message.slice(0, 300)));
  page.on("console", (m) => { const l = m.text().trim().split("\n")[0].slice(0, 220); linhas.push(l); appendFileSync("/tmp/out/console-" + nome + ".txt", ((Date.now() - t0) / 1000).toFixed(1) + " " + l + "\n"); });
  page.on("download", async (d) => { const f = "/tmp/out/" + nome + "_" + d.suggestedFilename(); await d.saveAs(f); arquivos.push(f); console.log("BAIXOU", d.suggestedFilename()); });
  if (config) await page.route(/configuracoes\/configuracao-prova-/, (r) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(config) }));
  let n = 0;
  const g = { page, browser, linhas, arquivos,
    diz: (s) => console.log(((Date.now() - t0) / 1000).toFixed(0) + "s", s),
    espera: (ms) => page.waitForTimeout(ms),
    passo: (ms) => page.evaluate((v) => { const agora = performance.now(); window.__passo = v; return agora; }, ms),
    quadros: async (n) => { const q = await page.evaluate(() => window.__quadros); await page.waitForFunction((f) => window.__quadros >= f, q + n, { timeout: 600000, polling: 50 }); },
    foto: async (s) => { const f = nome + "-" + String(++n).padStart(2, "0") + "-" + s + ".jpg"; await page.screenshot({ path: "/tmp/out/" + f, type: "jpeg", quality: 80, timeout: 60000 }); g.diz("foto " + f); },
    clique: async (x, y) => { await page.mouse.move(x, y); await page.waitForTimeout(400); await page.mouse.down(); await page.waitForTimeout(500); await page.mouse.up(); await page.waitForTimeout(500); },
    tecla: async (k, ms = 300) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); await page.waitForTimeout(400); },
    log: async (texto, ms = 60000, desde = 0) => { const fim = Date.now() + ms; while (Date.now() < fim) { if (linhas.slice(desde).some((l) => l.includes(texto))) return true; await page.waitForTimeout(200); } g.diz("NAO VEIO: " + texto); return false; },
  };
  return g;
}
export async function questionario(g, rotulo, { perguntas }) {
  const enviado = async (texto, acao) => { for (let t = 0; t < 5; t++) { const m = g.linhas.length; await acao(); if (await g.log(texto, 4000, m)) return true; } return false; };
  await g.foto(rotulo + "-emoji");
  await enviado("Open round questionnaire", async () => { await g.clique(560, 380); await g.clique(977, 412); }); await g.espera(1500);
  // A pagina das emocoes so avanca cheia: repete os cliques ate a seguinte abrir (ou, antes do tutorial, ate gravar).
  const emocoes = async () => { for (let i = 0; i < 9; i++) await g.clique(640 + i * 40, 173 + Math.round(i * 49.3)); };
  if (!perguntas) { const ok = await enviado("[DatabaseToCsv] Round questionnaire", async () => { await emocoes(); await g.foto(rotulo + "-eapb"); await g.clique(640, 662); }); if (!ok) { console.log("PAROU no questionario"); await g.browser.close(); process.exit(1); } return; }
  await emocoes(); await emocoes(); await g.foto(rotulo + "-eapb"); await g.clique(640, 662); await g.espera(2000);
  await enviado("[DatabaseToCsv] Round questionnaire", async () => { for (let i = 0; i < perguntas; i++) await g.clique(700 + i * 60, Math.round(159 + (i * (perguntas === 5 ? 400 : 340)) / (perguntas - 1))); await g.foto(rotulo + "-rodada"); await g.clique(640, 660); });
}
