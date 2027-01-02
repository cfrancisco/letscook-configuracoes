import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { explainProfile, profileOf, SCALE } from "../site/profile.js";

const { assistants } = JSON.parse(readFileSync(new URL("../site/padrao.json", import.meta.url)));

for (const [name, score, group, percent] of [
  ["Ana", 4.6, "facilitador", 100], ["Danilo", 3.1, "facilitador", 71.2], ["Carlos", 1.6, "neutro", 42.3],
  ["Breno", -0.6, "detrator", 0], ["Eva", -0.6, "detrator", 0],
]) {
  test(name + " of the game is " + group + " with " + score, () => {
    const profile = profileOf(assistants[name]);
    assert.deepEqual([profile.score, profile.group, profile.percent, profile.outside], [score, group, percent, false]);
    assert.match(profile.place, /^igual a /);
  });
}

const helper = (speed, sleepChance, helpFace) => ({ speed, sleepChance, helpFace });

// The same examples of AddedAssistantsTests.cs, in the repository of the game.
for (const [speed, sleepChance, helpFace, group] of [
  [3, 0.2, "Confused", "facilitador"], [2.35, 0, "Confused", "facilitador"], [2.34, 0, "Confused", "neutro"],
  [0.51, 0, "Confused", "neutro"], [0.5, 0, "Confused", "detrator"], [6, 0, "Happy", "facilitador"], [1, 1, "Angry", "detrator"],
]) {
  test([speed, sleepChance, helpFace].join(", ") + " is " + group, () =>
    assert.equal(profileOf(helper(speed, sleepChance, helpFace)).group, group));
}

test("says between whom the helper is", () => {
  assert.equal(profileOf(helper(3, 0.2, "Confused")).place, "entre Carlos e Danilo da coleta principal");
});

test("a helper outside the main collection says so and stays on the end of the bar", () => {
  const above = profileOf(helper(6, 0, "Happy"));
  assert.deepEqual([above.outside, above.percent, above.place], [true, 100, "acima da coleta principal"]);
  const below = profileOf(helper(1, 1, "Angry"));
  assert.deepEqual([below.outside, below.percent, below.place], [true, 0, "abaixo da coleta principal"]);
});

test("there is no profile while a value is invalid", () => {
  for (const values of [[0, 0.1, "Happy"], [NaN, 0.1, "Happy"], ["4", 0.1, "Happy"], [4, 1.1, "Happy"], [4, null, "Happy"],
    [4, 0.1, "Sad"], [4, 0.1, undefined]]) assert.equal(profileOf(helper(...values)), null);
});

test("the bar has the classic helpers in order", () => {
  assert.deepEqual(SCALE.marks.map((mark) => mark.name), ["Breno e Eva", "Carlos", "Danilo", "Ana"]);
  assert.ok(SCALE.detractorEnd < SCALE.facilitatorStart);
});

test("the explanation has the formula with its own numbers", () => {
  const { rule, details } = explainProfile();
  assert.match(rule, /4 × 0,9 \+ 1 = 4,6/);
  assert.match(rule, /entre os dois é neutro\.$/);
  assert.match(details, /^Os riscos da barra .*Breno e Eva −0,6, Carlos 1,6, Danilo 3,1, Ana 4,6/);
});
