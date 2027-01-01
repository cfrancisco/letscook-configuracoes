// A chopping time that goes with the walking speed: who walks faster chops faster. The page only
// suggests it. The game accepts any time, and its default is 3 s for every helper.

const SPEED_TIMES_SECONDS = 6;
const MAX_SECONDS = 4;

/** Seconds, with one decimal place. Null while the speed isn't a valid number. */
export function suggestedChopSeconds(speed) {
  if (!Number.isFinite(speed) || speed <= 0) return null;
  const seconds = Math.min(SPEED_TIMES_SECONDS / speed, MAX_SECONDS);
  return Math.max(0.1, Number(seconds.toFixed(1)));
}
