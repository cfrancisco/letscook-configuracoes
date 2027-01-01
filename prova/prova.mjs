import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
await Promise.all([["participante", "#play"], ["teste", "#play-test"]].map(async ([name, button]) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  await page.goto("https://cfrancisco.github.io/letscook-configuracoes/");
  await page.waitForFunction(() => document.querySelectorAll("#published option").length > 1);
  await page.selectOption("#published", "configuracao-exemplo-1");
  const [game] = await Promise.all([context.waitForEvent("page"), page.click(button)]);
  game.on("dialog", (d) => { console.log(name, "DIALOG", d.message().slice(0, 300)); d.dismiss(); });
  game.on("console", (m) => /study|config|version|erro/i.test(m.text()) && console.log(name, "console:", m.text().slice(0, 200)));
  console.log(name, game.url());
  await game.waitForTimeout(100000);
  await game.screenshot({ path: "/tmp/out/jogo-" + name + ".png", timeout: 60000 });
}));
await browser.close();
