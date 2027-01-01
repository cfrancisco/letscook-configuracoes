import { abrir, questionario } from "./jogo.mjs";
// plano.ajudantes[i]: quem joga a fase i (0 = treino); null = sem ajudante. plano.jogar(g, i): o que fazer dentro da fase.
export async function sessao(nome, url, config, plano) {
  const g = await abrir(config, nome);
  await g.page.goto(url); await g.log("[Protocol]", 120000); await g.espera(8000); console.log(g.linhas.filter((l) => l.includes("[Protocol]")).join(" | "));
  if (!g.linhas.some((l) => l.includes("[Protocol] Study"))) { await g.foto("recusou"); await g.browser.close(); process.exit(1); } await g.foto("inicio");
  await g.clique(430, 360); await g.espera(3000);
  await questionario(g, "antes", { perguntas: 0 });
  for (let i = 0; i < 14 && !g.linhas.some((l) => l.includes("Go to Select Assistant")); i++) { await g.tecla("KeyD"); await g.espera(500); }
  let marca = g.linhas.length;
  await g.espera(4000);
  for (let i = 0; i < plano.ajudantes.length; i++) {
    const quem = plano.ajudantes[i]; const r = "f" + i;
    if (quem === null) { await g.foto(r + "-aviso"); marca = g.linhas.length; await g.clique(640, 500); }
    else {
      const mostra = () => [...g.linhas].reverse().find((l) => l.includes("Showing Nickname"))?.match(/Nickname: (.*?) +with/)?.[1];
      for (let k = 0; k < 12 && mostra() !== quem; k++) await g.tecla("KeyD");
      await g.espera(500); await g.foto(r + "-escolha"); marca = g.linhas.length; await g.tecla("Enter");
    }
    await g.log(">> Starting level", 20000, marca); await g.espera(9000); await g.foto(r + "-comeco");
    if (plano.jogar) await plano.jogar(g, i, r);
    await g.log("Open Feedback Menu", plano.segundos * 3000, marca); await g.espera(3000);
    await questionario(g, r, { perguntas: quem === null ? 4 : 5 });
    marca = g.linhas.length; await g.clique(488, 538); await g.espera(5000);
  }
  await g.log("End of the session", 15000); await g.espera(6000); await g.foto("fim"); await g.espera(3000);
  console.log(nome, "arquivos", g.arquivos.join(" ")); await g.browser.close();
}
