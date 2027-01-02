// Where a helper stands between "detrator" and "facilitador": the faster, the more awake and the
// friendlier, the better. The page only shows it, and it is not in the file. The game does the same
// math for the personality column of the results of a new helper: AssistantConfig.Personality.

const FACE_VALUES = { Happy: 1, Confused: 0, Angry: -1 };
const FACILITATOR_FROM = 2.35; // halfway between Danilo and Carlos
const DETRACTOR_UP_TO = 0.5;   // halfway between Carlos and Breno

/** The helpers of the main data collection. They stay like this even when the researcher edits them. */
const CLASSIC_HELPERS = [
  { name: "Breno e Eva", speed: 1, sleepChance: 0.6, helpFace: "Angry" },
  { name: "Carlos", speed: 2, sleepChance: 0.2, helpFace: "Confused" },
  { name: "Danilo", speed: 3, sleepChance: 0.3, helpFace: "Happy" },
  { name: "Ana", speed: 4, sleepChance: 0.1, helpFace: "Happy" },
];

const scoreOf = ({ speed, sleepChance, helpFace }) =>
  Number((speed * (1 - sleepChance) + FACE_VALUES[helpFace]).toFixed(4));

const CLASSICS = CLASSIC_HELPERS.map((helper) => ({ name: helper.name, score: scoreOf(helper) }));
const LOWEST = CLASSICS[0].score;
const HIGHEST = CLASSICS.at(-1).score;

/** From 0 to 100, from the lowest to the highest helper of the main collection. */
const percentOf = (score) => Number((Math.min(1, Math.max(0, (score - LOWEST) / (HIGHEST - LOWEST))) * 100).toFixed(1));

/** What the bar needs: the marks of the classic helpers and where the three groups begin and end. */
export const SCALE = {
  marks: CLASSICS.map(({ name, score }) => ({ name, percent: percentOf(score) })),
  detractorEnd: percentOf(DETRACTOR_UP_TO),
  facilitatorStart: percentOf(FACILITATOR_FROM),
};

/** Null while one of the three values isn't valid. */
export function profileOf({ speed, sleepChance, helpFace }) {
  if (!Number.isFinite(speed) || speed <= 0) return null;
  if (!Number.isFinite(sleepChance) || sleepChance < 0 || sleepChance > 1) return null;
  if (!Object.hasOwn(FACE_VALUES, helpFace)) return null;

  const score = scoreOf({ speed, sleepChance, helpFace });
  const group = score >= FACILITATOR_FROM ? "facilitador" : score <= DETRACTOR_UP_TO ? "detrator" : "neutro";
  return { score, group, percent: percentOf(score), place: placeOf(score), outside: score > HIGHEST || score < LOWEST };
}

function placeOf(score) {
  if (score > HIGHEST) return "acima da coleta principal";
  if (score < LOWEST) return "abaixo da coleta principal";
  const same = CLASSICS.find((classic) => classic.score === score);
  if (same) return "igual a " + same.name + " da coleta principal";
  const next = CLASSICS.findIndex((classic) => classic.score > score);
  return "entre " + CLASSICS[next - 1].name + " e " + CLASSICS[next].name + " da coleta principal";
}

/** With the sign of subtraction, which doesn't break away from the number. */
export const showScore = (score) => String(score).replace(".", ",").replace("-", "\u2212");

/** The rule, which the page shows in bold, and the details after it. */
export function explainProfile() {
  const ana = CLASSIC_HELPERS.at(-1);
  const awake = Number((1 - ana.sleepChance).toFixed(2));
  const rule = "Perfil = velocidade × chance de não dormir + rosto (feliz " + FACE_VALUES.Happy + ", confuso " + FACE_VALUES.Confused +
    ", bravo " + showScore(FACE_VALUES.Angry) + "). A Ana, por exemplo: " + ana.speed + " × " + showScore(awake) + " + " +
    FACE_VALUES[ana.helpFace] + " = " + showScore(HIGHEST) + ". A partir de " + showScore(FACILITATOR_FROM) +
    " é facilitador, até " + showScore(DETRACTOR_UP_TO) + " é detrator, e entre os dois é neutro.";
  const details = "Os riscos da barra são os ajudantes da coleta principal, com os valores de lá: " +
    CLASSICS.map(({ name, score }) => name + " " + showScore(score)).join(", ") +
    ". Nos resultados, um ajudante novo recebe Good, Neutral ou Bad por esta conta, e os cinco do jogo ficam com o rótulo de sempre. " +
    "A velocidade trocada em uma fase não entra.";
  return { rule, details };
}
