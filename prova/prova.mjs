import { chromium } from "playwright";
const b=await chromium.launch(); const c=await b.newContext({viewport:{width:1280,height:860}}); const p=await c.newPage(); p.on("pageerror",e=>console.log("PROVA ERR",e.message));
for (let i=0;i<20;i++){ await p.goto("https://cfrancisco.github.io/letscook-configuracoes/?"+Date.now()); if(await p.$("#publish-dialog")) break; await p.waitForTimeout(5000); }
await p.waitForTimeout(1500);
console.log("PROVA lista",await p.$$eval("#published option",o=>o.map(x=>x.textContent)));
await p.selectOption("#published","configuracao-exemplo-1"); p.once("dialog",d=>d.accept()); await p.click("#use-as-base"); await p.waitForTimeout(800); console.log("PROVA base",await p.textContent("#file-name"),await p.isEnabled("#publish"));
await p.fill("#author","Prova"); await p.click("#publish"); await p.fill("#password","senha-errada"); await p.click("#publish-confirm"); await p.waitForSelector("#publish-error:not([hidden])"); console.log("PROVA aviso",await p.textContent("#publish-error"));
console.log("ARQ publicada "+(await p.screenshot({type:"jpeg",quality:70})).toString("base64"));
const [j]=await Promise.all([c.waitForEvent("page"),p.evaluate(()=>{document.querySelector("#publish-dialog").close();window.open("https://cfrancisco.github.io/LetCook/?config=configuracao-exemplo-1")})]); await j.waitForFunction(()=>window.letsCookConfig,null,{timeout:30000}); console.log("PROVA jogo recebeu",await j.evaluate(()=>letsCookConfig.name));
await b.close();
