import { sessao } from "./sessao.mjs"; import { tudo } from "./tudo-config.mjs"; import { salada, pedirCorte } from "./anda.mjs";
await sessao("tudo", "https://cfrancisco.github.io/LetCook/?config=configuracao-prova-2", await tudo(), { ajudantes: ["Fábio", null, "Breno", "Fábio"], segundos: 90,
  jogar: async (g, i, r) => { if (i === 1) await salada(g, r, true); else if (i > 1) await pedirCorte(g, r); } });
