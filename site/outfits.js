// The outfit of a helper added by a researcher: the colors of the hat and of the clothes. They are
// drawn once, here, and stay in the file, so that every participant sees the same helper.

// Away from the hats of the game: Ana red, Breno blue, Carlos and the chef green, Danilo black, Eva
// orange. Seven for at most five new helpers, so two of them never share a hat.
export const COLORS = {
  "#7B3FE4": "roxo",
  "#FF6FB5": "rosa",
  "#19C9B8": "turquesa",
  "#7A4A24": "marrom",
  "#F4F1EA": "branco",
  "#1E2F7A": "azul-marinho",
  "#B4E02E": "verde-limão",
};

/** others: the outfits of the other new helpers; current: the one being replaced. */
export function drawOutfit(others, current, random = Math.random) {
  const pick = (colors) => colors[Math.floor(random() * colors.length)];
  const taken = [...others, current].filter(Boolean).map((outfit) => outfit.hat.toUpperCase());
  const hat = pick(Object.keys(COLORS).filter((color) => !taken.includes(color)));
  return { hat, clothes: pick(Object.keys(COLORS).filter((color) => color !== hat)) };
}

/** "chapéu roxo, roupa rosa", for who doesn't see the picture. */
export function describeOutfit({ hat, clothes }) {
  const name = (color) => COLORS[color.toUpperCase()] ?? color;
  return "chapéu " + name(hat) + ", roupa " + name(clothes);
}
