// A configuração com tudo ligado, a partir do padrão do jogo.
export async function tudo() {
  const c = await (await fetch("https://raw.githubusercontent.com/cfrancisco/LetCook/master/Assets/Resources/protocol-default.json")).json();
  c.studyCode = "prova"; c.configVersion = 2; c.phases = c.phases.slice(0, 3);
  c.assistants["Fábio"] = { speed: 3, sleepChance: 0, chopSeconds: 2, helpFace: "Confused", outfit: { hat: "#FF6FB5", clothes: "#7B3FE4" } };
  c.assistants.Breno.sleepChance = 1;
  for (const a in c.assistants) c.gamesPerAssistant[a] = { Breno: 1, "Fábio": 1 }[a] ?? 0;
  c.lastDeliveriesPanel = { enabled: true, size: 30 };
  for (const f of [c.training, ...c.phases]) { f.end.seconds = 45; f.lettuce = true; f.lettucePoints = 15; }
  c.training.end.seconds = 25;
  Object.assign(c.phases[0], { hasAssistant: false, openPassage: true }); c.phases[0].end.seconds = 60;
  c.phases[1].perfectAssistant = true;
  return c;
}
