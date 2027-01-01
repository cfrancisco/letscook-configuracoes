import { chromium } from "playwright-core";
import { appendFileSync } from "node:fs";
export async function abrir(config, nome) {
  const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--mute-audio"] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 760 }, acceptDownloads: true });
  const page = await context.newPage(); const linhas = []; const t0 = Date.now(); const arquivos = [];
  page.on("dialog", (d) => { console.log("DIALOGO", d.message().slice(0, 500)); d.dismiss(); });
  page.on("pageerror", (e) => console.log("ERRO", e.message.slice(0, 300)));
  page.on("console", (m) => { const l = m.text().trim().split("\n")[0].slice(0, 220); linhas.push(l); appendFileSync("/tmp/out/console-" + nome + ".txt", ((Date.now() - t0) / 1000).toFixed(1) + " " + l + "\n"); });
  page.on("download", async (d) => { const f = "/tmp/out/" + nome + "_" + d.suggestedFilename(); await d.saveAs(f); arquivos.push(f); console.log("BAIXOU", d.suggestedFilename()); });
  if (config) await page.route("**/configuracoes/configuracao-prova-*.json", (r) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(config) }));
  let n = 0;
  const g = { page, browser, linhas, arquivos,
    diz: (s) => console.log(((Date.now() - t0) / 1000).toFixed(0) + "s", s),
    espera: (ms) => page.waitForTimeout(ms),
    foto: async (s) => { const f = nome + "-" + String(++n).padStart(2, "0") + "-" + s + ".jpg"; await page.screenshot({ path: "/tmp/out/" + f, type: "jpeg", quality: 70, timeout: 60000 }); g.diz("foto " + f); },
    clique: async (x, y) => { await page.mouse.move(x, y); await page.waitForTimeout(400); await page.mouse.down(); await page.waitForTimeout(350); await page.mouse.up(); await page.waitForTimeout(500); },
    tecla: async (k, ms = 300) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); await page.waitForTimeout(400); },
    log: async (texto, ms = 60000, desde = 0) => { const fim = Date.now() + ms; while (Date.now() < fim) { if (linhas.slice(desde).some((l) => l.includes(texto))) return true; await page.waitForTimeout(200); } g.diz("NAO VEIO: " + texto); return false; },
  };
  return g;
}
export async function questionario(g, rotulo, { perguntas }) {
  await g.foto(rotulo + "-emoji"); await g.clique(560, 380); await g.clique(977, 412); await g.espera(2500); await g.foto(rotulo + "-eapb");
  for (let i = 0; i < 9; i++) await g.clique(640 + i * 40, 173 + Math.round(i * 49.3));
  await g.foto(rotulo + "-eapb-cheia"); await g.clique(640, 662); await g.espera(2500); await g.foto(rotulo + "-depois-eapb");
  if (perguntas) { for (let i = 0; i < perguntas; i++) await g.clique(700 + i * 60, Math.round(159 + i * 400 / (perguntas - 1))); await g.foto(rotulo + "-rodada"); await g.clique(640, 660); await g.espera(2500); await g.foto(rotulo + "-depois-rodada"); }
}
