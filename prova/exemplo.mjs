import { sessao } from "./sessao.mjs"; import { pedirCorte } from "./anda.mjs";
const nomes = ["Ana", "Breno", "Carlos", "Danilo", "Eva"]; const c = await (await fetch("https://cfrancisco.github.io/letscook-configuracoes/configuracoes/configuracao-exemplo-1.json")).json();
const fila = nomes.flatMap((n) => Array(c.gamesPerAssistant[n]).fill(n));
await sessao("exemplo", "https://cfrancisco.github.io/LetCook/?config=configuracao-exemplo-1", null, { ajudantes: ["Carlos", ...fila], segundos: 120, jogar: async (g, i, r) => { if (i % 3 === 1) await pedirCorte(g, r); } });
