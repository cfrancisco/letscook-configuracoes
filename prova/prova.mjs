import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.on("pageerror", (e) => console.log("ERRO", e.message)); page.on("console", (m) => m.type() === "error" && console.log("console", m.text()));
await page.goto("http://localhost:8002/"); await page.waitForSelector("#assistants tbody tr"); await page.waitForTimeout(800);
const by = (path) => page.locator(`[data-path="${path}"]`);
const perfis = async (o) => console.log(o + ":", await page.locator("[data-profile]").evaluateAll((l) => l.map((c) => c.dataset.profile + " = " + c.innerText.replace(/\n/g, " / ") + " [" + c.children[1].title + "]")));
const section = page.locator("section", { has: page.locator("#assistants") });
await perfis("padrao"); await section.screenshot({ path: "/tmp/out/1-padrao.png" });
for (const n of ["Fábio", "Maria Clara", "Gabi"]) { await page.fill("#new-assistant", n); await page.keyboard.press("Enter"); }
await by("assistants.Fábio.speed").fill("3"); await by("assistants.Maria Clara.speed").fill("6"); await by("assistants.Maria Clara.helpFace").selectOption("Happy");
await by("assistants.Gabi.speed").fill("1"); await by("assistants.Gabi.sleepChance").fill("90"); await by("assistants.Gabi.helpFace").selectOption("Angry");
await by("assistants.Ana.sleepChance").fill("50"); await perfis("editado"); await section.screenshot({ path: "/tmp/out/2-editado.png" });
await by("assistants.Ana.sleepChance").fill("abc"); await perfis("invalido");
await page.setViewportSize({ width: 390, height: 900 }); await section.screenshot({ path: "/tmp/out/3-celular.png" });
console.log("explicacao", await page.locator("#profile-hint").innerText());
await browser.close();
