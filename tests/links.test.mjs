import assert from "node:assert/strict";
import { test } from "node:test";
import { participantLink, testLink } from "../site/links.js";

test("the participant's link never opens the test button", () => {
  assert.equal(participantLink("configuracao-adriana-1"),
    "https://cfrancisco.github.io/LetCook/?config=configuracao-adriana-1");
  // The game without a configuration always has the button.
  assert.equal(participantLink(""), null);
});

test("the test link is the same configuration with teste=1", () => {
  assert.equal(testLink("configuracao-adriana-1"),
    "https://cfrancisco.github.io/LetCook/?config=configuracao-adriana-1&teste=1");
  assert.equal(testLink(""), "https://cfrancisco.github.io/LetCook/");
});
