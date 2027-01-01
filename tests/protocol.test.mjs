import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { check, nameOf, parse, toCode, toText } from "../site/protocol.js";
import { checkFile } from "../scripts/check.mjs";

const text = readFileSync(new URL("../site/padrao.json", import.meta.url), "utf8");
const example = readFileSync(new URL("../configuracoes/configuracao-exemplo-1.json", import.meta.url), "utf8");

/** The default with one change: path "phases.0.chefSpeed", or a function. */
function changed(path, value) {
  const config = JSON.parse(text);
  if (typeof path === "function") path(config);
  else {
    const keys = path.split(".");
    keys.slice(0, -1).reduce((target, key) => target[key], config)[keys.at(-1)] = value;
  }
  return config;
}
const paths = (config) => check(config).problems.map((problem) => problem.path);

test("the game's default is valid", () => {
  assert.deepEqual(check(parse(text)), { problems: [], warnings: [] });
});

for (const [path, value] of [
  ["studyCode", ""], ["configVersion", -1], ["gamesPerAssistant.Ana", 1.5], ["assistants.Eva.speed", 0],
  ["assistants.Eva.sleepChance", 1.5], ["assistants.Eva.sleepChance", 0.125], ["assistants.Eva.chopSeconds", null],
  ["assistants.Eva.helpFace", "Sleepy"], ["lastDeliveriesPanel.enabled", 1], ["lastDeliveriesPanel.size", 0], ["training.end.seconds", 0],
  ["phases.0.end.seconds", 90.5], ["phases.0.end.type", "ambos"], ["phases.0.end.targetScore", 60],
  ["phases.0.chefSpeed", "4"], ["phases.0.assistantSpeed", -1], ["phases.0.orders.maxConcurrent", 6],
  ["phases.0.orders.intervalSeconds", 0], ["phases.0.expiration.penalty", -10], ["phases.0.pointsPerPlate", 0],
  ["phases.0.speedBonus", true], ["phases.0.lettuce", 1], ["phases.0.lettucePoints", 15], ["phases.1.index", 5],
  ["phases.0.chefsSpeed", 4],
]) {
  test("refuses " + path + " = " + JSON.stringify(value), () => assert.deepEqual(paths(changed(path, value)), [path]));
}

test("a missing field is a structural problem", () => {
  const { problems } = check(changed((config) => { delete config.phases[2].chefSpeed; }));
  assert.equal(problems.length, 1);
  assert.equal(problems[0].structural, true);
  assert.equal(problems[0].label, "Fase 3, velocidade do chef");
});

test("the games of the assistants add up to the number of phases", () => {
  assert.deepEqual(paths(changed((config) => config.phases.pop())), ["gamesPerAssistant"]);
});

/** A phase without a helper, as the page writes it. Eva plays one less. */
const alone = { hasAssistant: false, perfectAssistant: false, openPassage: true, assistantSpeed: null };

test("the games add up to the phases with a helper", () => {
  const config = changed((c) => Object.assign(c.phases[2], alone));
  assert.deepEqual(paths(config), ["gamesPerAssistant"]);
  config.gamesPerAssistant.Eva = 1;
  assert.deepEqual(check(config), { problems: [], warnings: [] });
});

for (const [field, value] of [["openPassage", false], ["assistantSpeed", 4], ["perfectAssistant", true]]) {
  test("refuses " + field + " = " + value + " in a phase without a helper", () => {
    assert.deepEqual(paths(changed((c) => Object.assign(c.phases[2], alone, { [field]: value }))), ["phases.2." + field]);
  });
}

test("without a helper in any phase, the training has none", () => {
  const config = changed((c) => {
    for (const phase of c.phases) Object.assign(phase, alone);
    for (const name of Object.keys(c.gamesPerAssistant)) c.gamesPerAssistant[name] = 0;
  });
  assert.deepEqual(paths(config), ["training.hasAssistant"]);
  Object.assign(config.training, alone);
  assert.deepEqual(paths(config), []);
});

test("a helper can be perfect, and the passage open, in any phase", () => {
  assert.deepEqual(paths(changed("phases.0.perfectAssistant", true)), []);
  assert.deepEqual(paths(changed("training.openPassage", true)), []);
});

const withNew = (name, values = {}, games = 0) => changed((c) => {
  c.gamesPerAssistant[name] = games;
  c.gamesPerAssistant.Ana -= games;
  c.assistants[name] = { speed: 2, sleepChance: 0.2, chopSeconds: 3, helpFace: "Happy",
    outfit: { hat: "#7B3FE4", clothes: "#F4F1EA" }, ...values };
});

test("a new helper has a name, games and an outfit", () => {
  assert.deepEqual(check(withNew("Fábio", {}, 1)), { problems: [], warnings: [] });
  assert.match(check(withNew("Fábio")).warnings.join(), /^Fábio tem 0 jogos/);
  assert.deepEqual(paths(withNew("Fábio", { outfit: { hat: "roxo", clothes: "#F4F1EA" } })), ["assistants.Fábio.outfit.hat"]);
  assert.deepEqual(paths(withNew("Fábio", { outfit: null })), ["assistants.Fábio.outfit"]);
  const config = withNew("Fábio");
  delete config.gamesPerAssistant.Fábio;
  assert.deepEqual(paths(config), ["gamesPerAssistant.Fábio"]);
});

// The same names as AddedAssistantsTests.cs, in the game.
for (const name of ["Maria Clara", "Ana-Júlia", "Zé"]) {
  test("accepts the name " + name, () => assert.deepEqual(paths(withNew(name)), []));
}
for (const name of ["", "Ana;2", " Zé", "Zé ", "Robô3", "Maximiliano Jr", "Zoë", "ana"]) {
  test("refuses the name '" + name + "'", () => assert.deepEqual(paths(withNew(name)), ["assistants." + name]));
}

test("ten helpers are the maximum", () => {
  const config = withNew("Fábio");
  for (const name of ["Gabi", "Hugo", "Iara", "João"]) {
    config.gamesPerAssistant[name] = 0;
    config.assistants[name] = config.assistants.Fábio;
  }
  assert.deepEqual(paths(config), []);
  config.gamesPerAssistant.Lia = 0;
  config.assistants.Lia = config.assistants.Fábio;
  assert.deepEqual(paths(config), ["assistants"]);
});

test("the helpers of the game have no outfit in the file", () => {
  assert.deepEqual(paths(changed((c) => { c.assistants.Ana.outfit = { hat: "#7B3FE4", clothes: "#F4F1EA" }; })), ["assistants.Ana.outfit"]);
});

test("a phase can end by score, in multiples of the points per plate", () => {
  assert.deepEqual(paths(changed("phases.0.end", { type: "score", targetScore: 60 })), []);
  assert.deepEqual(paths(changed("phases.0.end", { type: "score", targetScore: 50 })), ["phases.0.end.targetScore"]);
});

test("the panel of the last deliveries can be turned on", () => {
  assert.deepEqual(paths(changed("lastDeliveriesPanel", { enabled: true, size: 12 })), []);
});

test("the lettuce comes with its points", () => {
  const withLettuce = (points) => changed((config) => Object.assign(config.phases[0], { lettuce: true }, points));
  assert.deepEqual(paths(withLettuce({ lettucePoints: 15 })), []);
  assert.deepEqual(paths(withLettuce({})), ["phases.0.lettucePoints"]);
  assert.deepEqual(paths(withLettuce({ lettucePoints: 0 })), ["phases.0.lettucePoints"]);
});

test("warns when the lettuce may take the score past the target", () => {
  const config = (lettucePoints) => changed((c) =>
    Object.assign(c.phases[0], { end: { type: "score", targetScore: 60 }, lettuce: true, lettucePoints }));
  assert.match(check(config(15)).warnings.join(), /^Fase 1: a alface vale outra/);
  assert.deepEqual(check(config(20)).warnings, []);
});

test("warns about an order that never expires", () => {
  const { problems, warnings } = check(changed("phases.0.expiration.enabled", true));
  assert.equal(problems.length, 0);
  assert.match(warnings.join(), /^Fase 1: nenhum pedido chega a expirar/);
});

test("refuses text that only the game would refuse", () => {
  assert.throws(() => parse(text.replace('"studyCode"', '"studyCode": "a", "studyCode"')), /repetido/);
  assert.throws(() => parse(text.replace('"seconds": 90', '"seconds": 90.0')), /outro jeito/);
  assert.throws(() => parse("{"), /JSON válido/);
});

test("names are safe in a link", () => {
  assert.equal(toCode("  Adriana Conceição (piloto) "), "adriana-conceicao-piloto");
  assert.equal(toCode("../x?y=1&z"), "x-y-1-z");
  assert.equal(nameOf({ studyCode: "adriana", configVersion: 1 }), "configuracao-adriana-1");
});

test("a published file has the name that is inside it", () => {
  assert.deepEqual(checkFile("configuracao-exemplo-1.json", example), []);
  assert.match(checkFile("configuracao-exemplo-2.json", example)[0], /precisa ser configuracao-exemplo-1\.json/);
  assert.match(checkFile("x.json", toText(changed("studyCode", "Adriana 1")))[0], /adriana-1/);
  assert.match(checkFile("x.json", toText(changed("phases.0.chefSpeed", 0)))[0], /Fase 1, velocidade do chef/);
});

test("the link of the questionnaire is optional and has the two words", () => {
  const form = "https://docs.google.com/forms/d/e/abc/viewform?usp=pp_url&entry.1=CODIGO&entry.2=INICIO";
  assert.deepEqual(paths(changed("questionnaireUrl", form)), []);
  for (const wrong of ["", null, "https://forms.gle/abc", form.replace("https", "http"), form.replace("CODIGO", "codigo"),
    form.replace("&entry.2=INICIO", ""), form + "S", form + " ", form + "#x"]) {
    assert.deepEqual(paths(changed("questionnaireUrl", wrong)), ["questionnaireUrl"], String(wrong));
  }
});
