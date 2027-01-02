import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { draftOf, saveDraft } from "../site/draft.js";
import { check, parse } from "../site/protocol.js";

const defaults = JSON.parse(readFileSync(new URL("../site/padrao.json", import.meta.url), "utf8"));
const storage = () => {
  const items = {};
  return { items, setItem: (key, value) => { items[key] = value; } };
};

// config-link.js, in the game, reads this key and these two fields.
test("leaves for the game the same text that would be published, with the time", () => {
  const kept = storage();
  const config = { ...structuredClone(defaults), studyCode: "adriana", configVersion: 2 };
  config.phases[0].chefSpeed = 6.5;
  saveDraft(kept, defaults, new Date(0));
  saveDraft(kept, config, new Date("2027-01-01T21:05:00-03:00"));

  assert.deepEqual(Object.keys(kept.items), ["letscook-rascunho"]);
  const draft = JSON.parse(kept.items["letscook-rascunho"]);
  assert.equal(draft.savedAt, "2027-01-02T00:05:00.000Z");
  assert.deepEqual(parse(draft.text), config);
});

test("a draft doesn't need a name, but everything else has to be right", () => {
  const config = { ...structuredClone(defaults), studyCode: "", configVersion: 1 };
  assert.deepEqual(check(draftOf(config)).problems, []);
  assert.equal(config.studyCode, "", "the screen stays as it was");

  config.phases[0].chefSpeed = 0;
  assert.equal(check(draftOf(config)).problems.length, 1);
});
