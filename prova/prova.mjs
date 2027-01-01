import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome" });
const out = "/tmp/out/";
for (const [when, port] of [["antes", 8001], ["depois", 8002]]) {
  for (const [device, width, height] of [["computador", 1440, 900], ["tablet", 820, 1000], ["celular", 390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: device === "celular" ? 2 : 1,
      permissions: ["clipboard-read", "clipboard-write"] });
    const page = await context.newPage();
    page.on("pageerror", (e) => console.log("PAGEERROR", when, device, e.message));
    page.on("console", (m) => m.type() === "error" && console.log("CONSOLE", when, device, m.text()));
    await page.goto("http://localhost:" + port);
    await page.waitForFunction(() => document.querySelectorAll("#published option").length > 1);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: out + when + "-" + device + "-padrao.png" });
    const clip = () => page.evaluate(() => navigator.clipboard.readText());
    const state = async (label) => {
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      console.log(when, device, label, "overflow", wide, "play", await page.getAttribute("#play", "href"), "visible", await page.isVisible("#play"));
      if (when === "depois") {
        console.log("  test", await page.getAttribute("#play-test", "href"), "| hint:", await page.textContent("#participant-hint"));
        await page.click("#copy-test-link"); console.log("  copied test:", await clip(), "|", await page.textContent("#toast"));
        if (await page.isVisible("#copy-link")) { await page.click("#copy-link"); console.log("  copied participant:", await clip(), "|", await page.textContent("#toast")); }
      }
    };
    await state("padrao");
    await page.selectOption("#published", "configuracao-exemplo-1");
    await state("exemplo");
    await page.evaluate(() => { document.getElementById("toast").hidden = true; document.activeElement?.blur(); scrollTo(0, 0); });
    await page.mouse.move(0, 0);
    await page.waitForTimeout(300);
    await page.screenshot({ path: out + when + "-" + device + ".png", fullPage: false });
    if (device !== "tablet") await page.locator(".published").screenshot({ path: out + when + "-" + device + "-secao.png" });
    await page.selectOption("#published", "");
    if (when === "depois") console.log("  back to default: participant buttons visible", await page.isVisible("#copy-link"));
    await context.close();
  }
}
const page = await browser.newPage();
await page.route("**/lista.json", (route) => route.abort());
await page.goto("http://localhost:8002"); await page.waitForTimeout(800);
console.log("list failed:", await page.isVisible("#published-error"), (await page.textContent("#published-error")).replace(/\s+/g, " "));
await page.goto("http://localhost:8002"); await page.unroute("**/lista.json"); await page.reload(); await page.waitForTimeout(500);
await page.fill("#author", "Adriana"); await page.click("#use-as-base").catch(() => {});
await browser.close();
