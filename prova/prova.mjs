import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome" });
for (const [when, port] of [["antes", 8001], ["depois", 8002]]) {
  const page = await browser.newPage();
  await page.route("**/lista.json", async (route) => { await new Promise((r) => setTimeout(r, 2000)); route.continue(); });
  await page.goto("http://localhost:" + port);
  await page.waitForTimeout(500);
  console.log(when, "while loading, participant button visible:", await page.isVisible("#copy-link"));
  await page.waitForFunction(() => document.querySelectorAll("#published option").length > 1);
  await page.selectOption("#published", "configuracao-exemplo-1");
  console.log(when, "after choosing:", await page.isVisible("#copy-link"), await page.getAttribute("#play", "href"));
}
await browser.close();
