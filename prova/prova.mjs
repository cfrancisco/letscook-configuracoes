import { sessao } from "./sessao.mjs";
const base = await (await fetch("https://raw.githubusercontent.com/cfrancisco/LetCook/master/Assets/Resources/protocol-default.json")).json();
base.studyCode = "prova"; base.configVersion = 1; base.phases = base.phases.slice(0, 2);
for (const a in base.gamesPerAssistant) base.gamesPerAssistant[a] = { Carlos: 1, Danilo: 1 }[a] ?? 0;
for (const f of [base.training, ...base.phases]) { f.end.seconds = 25; f.lettuce = true; f.lettucePoints = 15; }
await sessao("ensaio", "https://cfrancisco.github.io/LetCook/?config=configuracao-prova-1", base, { ajudantes: ["Carlos", "Danilo", "Carlos"], segundos: 30, jogar: async (g, i, r) => {
  // salada: canto direito de baixo, caixa da alface em x=4
  const C = { ate: async (k, ms) => { await g.page.keyboard.down(k); await g.espera(ms); await g.page.keyboard.up(k); await g.espera(150); } };
  await C.ate("KeyS", 900); await C.ate("KeyD", 2200); await C.ate("KeyA", 280); await C.ate("KeyS", 300); await g.foto(r + "-caixa"); await g.tecla("Space", 120); await g.foto(r + "-pegou");
} });
