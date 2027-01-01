import { chromium } from "playwright-core";
import { readFileSync, copyFileSync } from "node:fs";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
page.on("pageerror", (e) => console.log("ERRO", e.message)); page.on("console", (m) => m.type() === "error" && console.log("console", m.text()));
await page.goto("http://localhost:8002/"); await page.waitForSelector("#assistants tbody tr"); await page.waitForTimeout(800);
const by = (path) => page.locator(`[data-path="${path}"]`);
const all = (title) => page.locator(`[aria-label="Todas as fases, ${title}"]`);
const checks = async (o) => console.log(o + ":", (await page.locator("#checks").innerText()).replace(/\n+/g, " | "), "||", (await page.locator("#summary").innerText()).replace(/\n+/g, " "));
await checks("inicio");
// fase 3 sem ajudante, 5 perfeita, 7 com passagem
await by("phases.2.hasAssistant").selectOption("alone"); await by("phases.4.hasAssistant").selectOption("perfect"); await by("phases.6.openPassage").check();
console.log("fase 3: passagem", await by("phases.2.openPassage").isChecked(), "travada", await by("phases.2.openPassage").isDisabled(), "velocidade travada", await by("phases.2.assistantSpeed").isDisabled());
await checks("fase 3 sem");
await by("gamesPerAssistant.Eva").fill("1"); await checks("Eva com 1");
for (const n of ["Fábio", "Ana", "Robô3", "Maria Clara", "Gabi", "Hugo", "Iara"]) { await page.fill("#new-assistant", n); await page.keyboard.press("Enter"); const p = page.locator("#new-assistant-problem"); console.log("adicionar", n, "->", (await p.isVisible()) ? await p.innerText() : "ok"); if (await p.isVisible()) await page.fill("#new-assistant", ""); }
console.log("botao adicionar travado com 10:", await page.locator("#add-assistant").isDisabled());
console.log("cores", await page.locator(".outfit").evaluateAll((l) => l.map((e) => e.title)));
const section = page.locator("section", { has: page.locator("#assistants") });
await section.screenshot({ path: "/tmp/out/1-ajudantes-10.png" });
await page.click('[aria-label="Tirar Gabi"]'); await page.click('[aria-label="Tirar Hugo"]'); await page.click('[aria-label="Tirar Iara"]');
const before = await page.locator(".outfit").first().getAttribute("title"); await page.click('[aria-label="Sortear outras cores para Fábio"]');
console.log("sortear:", before, "->", await page.locator(".outfit").first().getAttribute("title"), "| foco", await page.evaluate(() => document.activeElement.ariaLabel));
await by("gamesPerAssistant.Fábio").fill("2"); await by("gamesPerAssistant.Ana").fill("1"); await by("gamesPerAssistant.Breno").fill("1"); await by("assistants.Fábio.speed").fill("3");
await page.click('[data-suggestion="Fábio"]'); await by("phases.0.lettuce").check();
await page.fill("#author", "Prova"); await checks("pronto");
await section.screenshot({ path: "/tmp/out/2-ajudantes.png" });
await page.locator("section", { has: page.locator("#phases") }).screenshot({ path: "/tmp/out/3-fases.png" });
const download = async (to) => { const [d] = await Promise.all([page.waitForEvent("download"), page.click("#download")]); copyFileSync(await d.path(), to); return JSON.parse(readFileSync(to, "utf8")); };
const file = await download("/tmp/out/arquivo.json"); console.log("arquivo", JSON.stringify(file.gamesPerAssistant), JSON.stringify(file.assistants.Fábio), JSON.stringify(file.phases[2]));
// reabrir o arquivo baixado e um antigo
await page.setInputFiles("#open-file", "/tmp/out/arquivo.json"); await page.waitForTimeout(300); await checks("reaberto");
await all("Ajudante").selectOption("alone"); await checks("todas sem");
await by("training.hasAssistant").selectOption("alone"); for (const n of Object.keys(file.gamesPerAssistant)) await by("gamesPerAssistant." + n).fill("0"); await checks("todas e treino sem");
console.log("velocidade de todas travada", await all("Velocidade do ajudante").isDisabled());
await all("Ajudante").selectOption("with"); console.log("volta: passagem fechada", !(await by("phases.0.openPassage").isChecked()));
page.on("dialog", (d) => d.accept()); await page.click("#restart"); await page.waitForTimeout(200); await checks("recomecar");
await page.selectOption("#published", "configuracao-exemplo-1"); await page.click("#use-as-base"); await page.waitForTimeout(500); await checks("exemplo antigo");
await browser.close();
