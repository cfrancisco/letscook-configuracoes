import assert from "node:assert/strict";
import { test } from "node:test";
import { suggestedChopSeconds } from "../site/suggestion.js";

for (const [speed, seconds] of [[4, 1.5], [3, 2], [2, 3], [1, 4], [0.5, 4], [1.5, 4], [3.5, 1.7], [1000, 0.1]]) {
  test("speed " + speed + " goes with " + seconds + " s", () => assert.equal(suggestedChopSeconds(speed), seconds));
}

test("there is no suggestion without a valid speed", () => {
  for (const speed of [0, -1, NaN, null, undefined, "4"]) assert.equal(suggestedChopSeconds(speed), null);
});
