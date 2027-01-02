import { sessao } from "./sessao.mjs"; import { tudo } from "./tudo-config.mjs"; import { saladaDoChef } from "./anda.mjs";
const c = await tudo(); c.phases = c.phases.slice(0, 2); for (const f of [c.training, ...c.phases]) f.chefDelivery = true; c.phases[0].end.seconds = 90; c.phases[1].end.seconds = 90; c.training.end.seconds = 15;
for (const a in c.assistants) c.gamesPerAssistant[a] = a === "Fábio" ? 1 : 0;
await sessao("chef", "https://cfrancisco.github.io/LetCook/?config=configuracao-prova-2", c, { ajudantes: ["Fábio", null, "Fábio"], segundos: 90, jogar: async (g, i, r) => { if (i > 0) { await saladaDoChef(g, r); } } });
