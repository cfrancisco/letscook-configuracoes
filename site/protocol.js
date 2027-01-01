// The rules of the game's configuration file, in one place: the page uses them while the
// researcher types, and scripts/check.mjs uses them before anything is published.
// They mirror Assets/Scripts/Protocol/ProtocolReader.cs in the game (contract:
// specs/001-config-geral-pesquisa/contracts/protocol.md). The game checks everything again.

/** The helpers of the game, always in the file. Any other name is one that a researcher added. */
export const ASSISTANTS = ["Ana", "Breno", "Carlos", "Danilo", "Eva"];
export const MAX_ASSISTANTS = 10;
export const HELP_FACES = ["Happy", "Confused", "Angry"];
export const MAX_ORDERS = 5;
/** What the page writes when the lettuce is turned on. */
export const LETTUCE_POINTS = 15;
const MAX_INT = 2147483647;
// Only letters that the fonts of the game have. The name also goes to the CSV, separated by ";".
const LETTERS = "[A-Za-záàâãçéêíóôõúüÁÀÂÃÇÉÊÍÓÔÕÚÜ]+";
const ASSISTANT_NAME = new RegExp("^(?=.{1,12}$)" + LETTERS + "([ -]" + LETTERS + ")*$");

const PHASE_LABELS = {
  "hasAssistant": "ajudante na fase",
  "perfectAssistant": "ajudante perfeito",
  "openPassage": "passagem aberta",
  "end": "fim da fase",
  "end.type": "como a fase termina",
  "end.seconds": "duração",
  "end.targetScore": "meta de pontos",
  "chefSpeed": "velocidade do chef",
  "assistantSpeed": "velocidade do ajudante na fase",
  "orders.intervalSeconds": "intervalo entre pedidos",
  "orders.maxConcurrent": "pedidos ao mesmo tempo",
  "expiration.enabled": "pedido expira",
  "expiration.seconds": "prazo do pedido",
  "expiration.penalty": "pontos perdidos",
  "pointsPerPlate": "pontos por prato",
  "speedBonus": "bônus de rapidez",
  "lettuce": "alface",
  "lettucePoints": "pontos da alface",
};
const ASSISTANT_LABELS = {
  speed: "velocidade",
  sleepChance: "chance de dormir",
  chopSeconds: "tempo de corte",
  helpFace: "rosto quando ajuda",
};

/** "phases.2.end.seconds" becomes "Fase 3, duração". Unknown paths are shown as they are. */
export function describe(path) {
  const [first, ...others] = path.split(".");
  const rest = others.join(".");
  if (first === "training") return "Treino" + (rest ? ", " + (PHASE_LABELS[rest] ?? rest) : "");
  if (first === "phases" && others.length > 0) {
    const field = others.slice(1).join(".");
    return "Fase " + (Number(others[0]) + 1) + (field ? ", " + (PHASE_LABELS[field] ?? field) : "");
  }
  if (first === "gamesPerAssistant") return rest ? rest + ", jogos" : "Jogos por ajudante";
  if (first === "assistants" && others.length === 2) return others[0] + ", " + (ASSISTANT_LABELS[others[1]] ?? others[1]);
  if (path === "lastDeliveriesPanel.size") return "Painel das últimas entregas, quantas";
  if (path === "questionnaireUrl") return "Link do questionário";
  if (path === "studyCode") return "Nome da configuração";
  if (path === "configVersion") return "Número da configuração";
  return path;
}

/** The helpers of the game and then the added ones, in the order of the selection screen. */
export function assistantNames(config) {
  return [...ASSISTANTS, ...Object.keys(config.assistants).filter((name) => !ASSISTANTS.includes(name))];
}

/** What is wrong with the name of a new helper. Null when it can be used. */
export function nameProblem(name, others) {
  if (!ASSISTANT_NAME.test(name)) return "o nome precisa ter de 1 a 12 letras, com espaço ou hífen só no meio";
  const taken = others.some((other) => other.toLowerCase() === name.toLowerCase());
  return taken ? "já existe um ajudante com este nome" : null;
}

/**
 * Lists everything that would keep the game from starting. Each problem has the path of the
 * field, a message, and "structural": true when a field is missing, unknown or of the wrong
 * kind, which the form of the page can't show.
 */
export function check(config) {
  const problems = [];
  const warnings = [];
  const add = (path, message, structural = false) =>
    problems.push({ path, label: describe(path), message, structural });

  if (!isObject(config)) {
    add("arquivo", "precisa ser um objeto JSON, entre { e }", true);
    return { problems, warnings };
  }
  if (config.schemaVersion !== 1) {
    add("schemaVersion", "o jogo só lê a versão 1", true);
    return { problems, warnings };
  }

  const root = section(config, "", add);
  root.skip("schemaVersion");
  root.text("studyCode");
  root.integer("configVersion", 0);

  const games = root.object("gamesPerAssistant");
  const assistants = root.object("assistants");
  let totalGames = 0;
  const names = isObject(config.assistants) ? assistantNames(config) : ASSISTANTS;
  names.forEach((name, i) => {
    const isNew = i >= ASSISTANTS.length;
    const problem = isNew ? nameProblem(name, names.slice(0, i)) : null;
    if (problem) assistants.problem(name, problem, true);
    totalGames += games.integer(name, 0) ?? 0;
    const assistant = assistants.object(name);
    assistant.positive("speed");
    assistant.chance("sleepChance");
    assistant.positive("chopSeconds");
    assistant.choice("helpFace", HELP_FACES);
    if (isNew) {
      const outfit = assistant.object("outfit");
      outfit.color("hat");
      outfit.color("clothes");
      outfit.finish();
    }
    assistant.finish();
  });
  if (names.length > MAX_ASSISTANTS) {
    add("assistants", "o máximo é " + MAX_ASSISTANTS + " ajudantes, contando os " + ASSISTANTS.length + " do jogo", true);
  }
  games.finish();
  assistants.finish();

  if (Object.hasOwn(config, "questionnaireUrl")) checkQuestionnaire(config.questionnaireUrl, root);

  const panel = root.object("lastDeliveriesPanel");
  panel.boolean("enabled");
  panel.integer("size", 1);
  panel.finish();

  checkPhase(root.object("training"), "training", warnings);

  const phases = root.array("phases");
  if (phases && phases.length === 0) add("phases", "a sessão precisa ter pelo menos uma fase");
  (phases ?? []).forEach((item, i) => {
    const path = "phases." + i;
    if (!isObject(item)) return add(path, "precisa ser um objeto, entre { e }", true);
    const phase = section(item, path + ".", add);
    const index = phase.integer("index", 1);
    if (index !== undefined && index !== i + 1) {
      phase.problem("index", "as fases precisam estar em ordem; aqui o esperado é " + (i + 1), true);
    }
    checkPhase(phase, path, warnings);
  });
  root.finish();

  if (problems.length > 0) return { problems, warnings };

  const withAssistant = phases.filter((phase) => phase.hasAssistant).length;
  if (totalGames !== withAssistant) {
    add("gamesPerAssistant", "a soma dos jogos (" + totalGames + ") precisa ser igual ao número de fases com ajudante (" +
      withAssistant + ")");
  } else if (withAssistant === 0 && config.training.hasAssistant) {
    add("training.hasAssistant", "nenhuma fase tem ajudante, então o treino também precisa ser sem ajudante");
  }
  for (const name of names.slice(ASSISTANTS.length)) {
    if (config.gamesPerAssistant[name] === 0) warnings.push(name + " tem 0 jogos, então não pode ser escolhido.");
  }
  return { problems, warnings };
}

/** Optional. The game changes the two words into the code and the start of each session. */
function checkQuestionnaire(url, root) {
  root.skip("questionnaireUrl");
  const text = typeof url === "string" ? url : "";
  if (!/^https:\/\/docs\.google\.com\/forms\/[^\s#]+$/.test(text)) {
    root.problem("questionnaireUrl", "precisa ser o link preenchido do Google Forms, que começa com https://docs.google.com/forms/");
  } else if (!/=CODIGO(&|$)/.test(text) || !/=INICIO(&|$)/.test(text)) {
    root.problem("questionnaireUrl", "falta escrever CODIGO e INICIO nas duas respostas, antes de copiar o link");
  }
}

function checkPhase(phase, path, warnings) {
  const hasAssistant = phase.boolean("hasAssistant");
  const perfect = phase.boolean("perfectAssistant");
  const openPassage = phase.boolean("openPassage");
  phase.positive("chefSpeed");
  const assistantSpeed = phase.positive("assistantSpeed", { orNull: true });
  // The form of the page always writes these three together.
  if (hasAssistant === false) {
    if (openPassage === false) phase.problem("openPassage", "a fase sem ajudante precisa da passagem aberta", true);
    if (typeof assistantSpeed === "number") phase.problem("assistantSpeed", "a fase não tem ajudante; use null", true);
    if (perfect) phase.problem("perfectAssistant", "a fase não tem ajudante; use false", true);
  }
  const points = phase.integer("pointsPerPlate", 1);
  const bonus = phase.boolean("speedBonus");

  let lettucePoints;
  if (phase.boolean("lettuce")) lettucePoints = phase.integer("lettucePoints", 1);
  else phase.refuse("lettucePoints", "só existe com a alface ligada");

  const orders = phase.object("orders");
  orders.positive("intervalSeconds");
  const maxConcurrent = orders.integer("maxConcurrent", 1);
  if (maxConcurrent > MAX_ORDERS) orders.problem("maxConcurrent", "o máximo é " + MAX_ORDERS);
  orders.finish();

  const expiration = phase.object("expiration");
  const expires = expiration.boolean("enabled");
  const orderSeconds = expiration.positive("seconds");
  expiration.integer("penalty", 0);
  expiration.finish();
  if (bonus && expires === false) phase.problem("speedBonus", "o bônus só funciona com a expiração de pedidos ligada");

  const end = phase.object("end");
  const type = end.text("type");
  let seconds, target;
  if (type === "time") {
    seconds = end.integer("seconds", 1);
    end.refuse("targetScore", "a fase termina por tempo, então não pode ter meta");
  } else if (type === "score") {
    target = end.integer("targetScore", 1);
    end.refuse("seconds", "a fase termina por pontos, então não pode ter duração");
    if (target !== undefined && points !== undefined && target % points !== 0) {
      end.problem("targetScore", "a meta (" + target + ") precisa ser múltipla dos pontos por prato (" + points + ")");
    }
  } else {
    if (type !== undefined) end.problem("type", "use time (tempo) ou score (pontos)", true);
    end.skip("seconds");
    end.skip("targetScore");
  }
  end.finish();
  phase.finish();

  const label = describe(path);
  if (type === "score" && (bonus || expires)) {
    warnings.push(label + ": com bônus ou expiração, os pontos podem passar da meta sem ser iguais a ela.");
  }
  if (type === "score" && lettucePoints !== undefined && lettucePoints !== points) {
    warnings.push(label + ": a alface vale outra quantidade de pontos, então o total pode passar da meta sem ser igual a ela.");
  }
  if (type === "time" && expires && orderSeconds >= seconds) {
    warnings.push(label + ": nenhum pedido chega a expirar, porque o prazo (" + orderSeconds +
      " s) não é menor que a fase (" + seconds + " s).");
  }
}

/** One object of the file. Reads return undefined when there is a problem, already reported. */
function section(source, prefix, add) {
  const known = new Set();
  const problem = (field, message, structural) => add(prefix + field, message, structural);
  const take = (field) => {
    known.add(field);
    if (source === undefined) return undefined;
    if (Object.hasOwn(source, field)) return source[field];
    problem(field, "campo faltando", true);
    return undefined;
  };
  // The game stores these values with single precision.
  const toFloat = (value) => (typeof value === "number" ? Math.fround(value) : NaN);

  return {
    problem,
    skip: (field) => known.add(field),
    refuse(field, message) {
      known.add(field);
      if (source !== undefined && Object.hasOwn(source, field)) problem(field, message, true);
    },
    finish() {
      if (source === undefined) return;
      for (const field of Object.keys(source)) {
        if (!known.has(field)) problem(field, "campo desconhecido", true);
      }
    },
    object(field) {
      const value = take(field);
      if (value !== undefined && !isObject(value)) problem(field, "precisa ser um objeto, entre { e }", true);
      return section(isObject(value) ? value : undefined, prefix + field + ".", add);
    },
    array(field) {
      const value = take(field);
      if (value === undefined || Array.isArray(value)) return value;
      problem(field, "precisa ser uma lista, entre [ e ]", true);
      return undefined;
    },
    text(field) {
      const value = take(field);
      if (value === undefined || (typeof value === "string" && value.trim() !== "")) return value;
      problem(field, "não pode ficar vazio");
      return undefined;
    },
    boolean(field) {
      const value = take(field);
      if (value === undefined || typeof value === "boolean") return value;
      problem(field, "precisa ser true ou false", true);
      return undefined;
    },
    integer(field, minimum) {
      const value = take(field);
      if (value === undefined) return undefined;
      if (Number.isInteger(value) && value >= minimum && value <= MAX_INT) return value;
      problem(field, "precisa ser um número inteiro, no mínimo " + minimum);
      return undefined;
    },
    positive(field, { orNull = false } = {}) {
      const value = take(field);
      if (value === undefined || (orNull && value === null)) return value;
      const number = toFloat(value);
      if (Number.isFinite(number) && number > 0) return value;
      problem(field, "precisa ser um número maior que zero" + (orNull ? ", ou ficar vazio" : ""));
      return undefined;
    },
    chance(field) {
      const value = take(field);
      if (value === undefined) return undefined;
      const percent = toFloat(value) * 100;
      if (percent >= 0 && percent <= 100 && Math.abs(percent - Math.round(percent)) < 1e-4) return value;
      problem(field, "precisa ser de 0% a 100%, sem casas decimais");
      return undefined;
    },
    choice(field, options) {
      const value = take(field);
      if (value === undefined || options.includes(value)) return value;
      problem(field, "use " + options.join(", "), true);
      return undefined;
    },
    color(field) {
      const value = take(field);
      if (value === undefined || (typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value))) return value;
      problem(field, "precisa ser uma cor como #7B3FE4", true);
      return undefined;
    },
  };
}

function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// ---------------------------------------------------------------------------
// Names: configuracao-adriana-1 is version 1 of the study "adriana"
// ---------------------------------------------------------------------------

/** "Adriana Piloto" becomes "adriana-piloto": letters, numbers and hyphens, safe in a link. */
export function toCode(text) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
}

export function nameOf(config) {
  return "configuracao-" + config.studyCode + "-" + config.configVersion;
}

/** The text that goes in the file: always written the same way. */
export function toText(config) {
  return JSON.stringify(config, null, 2) + "\n";
}

/**
 * Reads the text of a file. Besides an invalid JSON, it refuses what JSON.parse accepts in
 * silence and the game doesn't: a repeated field, or 90.0 where an integer is expected.
 */
export function parse(text) {
  let config;
  try {
    config = JSON.parse(text);
  } catch (error) {
    throw new Error("O arquivo não é um JSON válido: " + error.message);
  }
  const compact = text.replace(/("(?:[^"\\]|\\.)*")|\s+/g, "$1");
  if (compact !== JSON.stringify(config)) {
    throw new Error("O arquivo tem um campo repetido ou um número escrito de outro jeito (como 90.0). Gere o arquivo de novo pela página.");
  }
  return config;
}
