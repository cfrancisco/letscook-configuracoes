import { chromium } from "playwright";
const J="https://cfrancisco.github.io/LetCook/";
const b=await chromium.launch({args:["--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"]});
for (const [n,q] of [["exemplo","?config=configuracao-exemplo-1"],["teste","?config=configuracao-exemplo-1&teste=1"],["inexistente","?config=configuracao-nao-existe-1"]]) {
  const p=await b.newPage({viewport:{width:1280,height:760}}); const reqs=[];
  p.on("pageerror",e=>console.log(n,"ERR",e.message)); p.on("response",r=>{if(/workers\.dev|configuracoes/.test(r.url())) reqs.push(r.status()+" "+r.url());});
  p.on("console",m=>{if(/Protocol|versi|Version/i.test(m.text())) console.log(n,"console",m.text().slice(0,200));});
  await p.goto(J+q);
  await p.waitForFunction(()=>document.querySelector("#unity-loading-bar").style.display==="none",null,{timeout:240000}).catch(e=>console.log(n,"não abriu em 4 min"));
  await p.waitForTimeout(n==="inexistente"?500:20000);
  console.log(n,reqs, "problema:",await p.evaluate(()=>{const e=document.querySelector("#config-problem");return getComputedStyle(e).display==="none"?null:e.innerText}), "config na página:", await p.evaluate(()=>window.letsCookConfig&&[window.letsCookConfig.name,window.letsCookConfig.text.length]));
  console.log("ARQ "+n+" "+(await p.screenshot({type:"jpeg",quality:70})).toString("base64")); await p.close();
}
await b.close();
