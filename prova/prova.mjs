import { abrir, questionario } from "./jogo.mjs";
const base = await (await fetch("https://raw.githubusercontent.com/cfrancisco/LetCook/master/Assets/Resources/protocol-default.json")).json();
base.studyCode = "prova"; base.configVersion = 1; base.phases = base.phases.slice(0, 2);
for (const a in base.gamesPerAssistant) base.gamesPerAssistant[a] = { Ana: 1, Danilo: 1 }[a] ?? 0;
for (const f of [base.training, ...base.phases]) f.end.seconds = 25;
const g = await abrir(base, "explora");
await g.page.goto("https://cfrancisco.github.io/LetCook/?config=configuracao-prova-1"); await g.log("[Protocol]", 120000); await g.espera(8000); await g.foto("inicio");
await g.clique(430, 360); await g.espera(4000);
await questionario(g, "antes", { perguntas: 0 });
for (let i = 0; i < 9; i++) { await g.tecla("KeyD"); await g.espera(500); if (i % 3 === 2) await g.foto("tutorial-" + i); }
await g.tecla("Enter"); await g.espera(3000); await g.foto("enter");
await g.clique(1030, 85); await g.espera(4000); await g.foto("jogar");
for (let k = 0; k < 8; k++) { await g.espera(8000); await g.foto("treino-" + k); }
await g.browser.close();
