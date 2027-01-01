import assert from "node:assert/strict";
import { test } from "node:test";
import { COLORS, describeOutfit, drawOutfit } from "../site/outfits.js";
import { ASSISTANTS, MAX_ASSISTANTS } from "../site/protocol.js";

test("two new helpers never have the same hat, even at the maximum", () => {
  for (let round = 0; round < 200; round++) {
    const outfits = [];
    while (ASSISTANTS.length + outfits.length < MAX_ASSISTANTS) outfits.push(drawOutfit(outfits));
    assert.equal(new Set(outfits.map((outfit) => outfit.hat)).size, outfits.length);
    for (const { hat, clothes } of outfits) {
      assert.ok(hat in COLORS && clothes in COLORS);
      assert.notEqual(hat, clothes);
    }
  }
});

test("drawing again always changes the hat", () => {
  const others = Object.keys(COLORS).slice(0, 4).map((hat) => ({ hat, clothes: "#F4F1EA" }));
  const current = { hat: Object.keys(COLORS)[4], clothes: "#F4F1EA" };
  for (let round = 0; round < 50; round++) assert.notEqual(drawOutfit(others, current).hat, current.hat);
});

test("an outfit has a name to be read aloud", () => {
  assert.equal(describeOutfit({ hat: "#7b3fe4", clothes: "#123456" }), "chapéu roxo, roupa #123456");
});
