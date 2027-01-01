import { chromium } from "playwright"; import { readFileSync } from "node:fs"; import { createHash } from "node:crypto";
const S="https://letscook.francisco-a-cabelo.workers.dev"; const sha=(t)=>createHash("sha256").update(t).digest("hex");
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1100,height:640}});
const foto=async(n)=>console.log("ARQ "+n+" "+(await p.screenshot({type:"jpeg",quality:70})).toString("base64"));
p.on("pageerror",e=>console.log("ERR",e.message));
// do endereço do jogo e da página
await p.goto("https://cfrancisco.github.io/letscook-configuracoes/");
console.log("lista", await p.evaluate(async S=>(await fetch(S+"/api/configuracoes")).text(),S));
const novo=await p.evaluate(async S=>(await fetch(S+"/api/configuracoes/configuracao-exemplo-1")).text(),S);
const velho=await p.evaluate(async()=>(await fetch("configuracoes/configuracao-exemplo-1.json")).text());
console.log("exemplo igual ao do GitHub", novo===velho, sha(novo));
console.log("publicar sem senha certa", await p.evaluate(async S=>{const r=await fetch(S+"/api/configuracoes",{method:"POST",headers:{Authorization:"Bearer errada"},body:"{}"});return r.status+" "+await r.text();},S));
console.log("resultados fora da página do servidor", await p.evaluate(async S=>{try{return (await fetch(S+"/api/sessoes")).status}catch(e){return "barrado: "+e.message}},S));
await p.addScriptTag({content:readFileSync("prova/config-link.js","utf8")+"\n;window.__ok=Object.keys(window).filter(k=>/config/i.test(k));"}).catch(e=>console.log("tag",e.message));
console.log("globais", await p.evaluate(()=>window.__ok));
// página dos pesquisadores
const r=await p.goto(S+"/"); console.log("página",r.status(),r.headers()["content-security-policy"]?.slice(0,60));
await foto("entrar"); await p.fill("#password","senha-errada-de-teste"); await p.click("#login-form button"); await p.waitForSelector("#login-error:not([hidden])"); console.log("aviso:",await p.textContent("#login-error"));
for (const [m,u] of [["GET","/api/sessoes"],["GET","/api/pesquisadores"],["GET","/api/nada"]]) { const x=await fetch(S+u,{method:m}); console.log(m,u,x.status,await x.text()); }
await b.close();
