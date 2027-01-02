import { draftOf, saveDraft } from "./draft.js";
import { DRAFT_LINK, participantLink, testLink } from "./links.js";
import { describeOutfit, drawOutfit } from "./outfits.js";
import { explainProfile, profileOf, SCALE, showScore } from "./profile.js";
import {
  ASSISTANTS, assistantNames, check, describe, LETTUCE_POINTS, MAX_ASSISTANTS, nameOf, nameProblem, parse, toCode, toText,
  withNewFields,
} from "./protocol.js";
import { fromName, listPublished, publish, readPublished } from "./server.js";
import { suggestedChopSeconds } from "./suggestion.js";

const FACES = [["Happy", "Feliz"], ["Confused", "Confuso"], ["Angry", "Bravo"]];

// The three ways of a phase, written in hasAssistant and perfectAssistant.
const HELP = [["with", "com"], ["perfect", "perfeito"], ["alone", "sem"]];

// Columns of the phases table. "path" is relative to the phase; "all" is what the row "Todas" writes.
const PHASE_COLUMNS = [
  { title: "Termina por", kind: "end" },
  { title: "Duração ou meta", unit: "s ou pontos", path: (phase) => phase.end.type === "score" ? "end.targetScore" : "end.seconds" },
  { title: "Chef", unit: "velocidade", path: () => "chefSpeed" },
  { title: "Ajudante", kind: "help", path: () => "hasAssistant" },
  { title: "Velocidade do ajudante", path: () => "assistantSpeed", empty: "própria", needsAssistant: true },
  { title: "Passagem aberta", kind: "checkbox", path: () => "openPassage", needsAssistant: true },
  { title: "Entrega do lado do cozinheiro", kind: "checkbox", path: () => "chefDelivery" },
  { title: "Novo pedido a cada", unit: "s", path: () => "orders.intervalSeconds" },
  { title: "Pedidos ao mesmo tempo", unit: "1 a 5", path: () => "orders.maxConcurrent" },
  { title: "Expira", kind: "checkbox", path: () => "expiration.enabled" },
  { title: "Prazo", unit: "s", path: () => "expiration.seconds", needsExpiration: true },
  { title: "Perde", unit: "pontos", path: () => "expiration.penalty", needsExpiration: true },
  { title: "Pontos por prato", path: () => "pointsPerPlate" },
  { title: "Bônus de rapidez", kind: "checkbox", path: () => "speedBonus", needsExpiration: true },
  { title: "Alface", kind: "checkbox", path: () => "lettuce" },
  { title: "Pontos da alface", path: () => "lettucePoints", needsLettuce: true },
];
const ASSISTANT_COLUMNS = [
  { title: "Jogos", unit: "vezes que pode ser escolhido", path: (name) => "gamesPerAssistant." + name },
  { title: "Velocidade", path: (name) => "assistants." + name + ".speed" },
  { title: "Chance de dormir", unit: "%", path: (name) => "assistants." + name + ".sleepChance", percent: true },
  { title: "Tempo de corte", unit: "s", path: (name) => "assistants." + name + ".chopSeconds", suggestion: true },
  { title: "Rosto quando ajuda", kind: "face", path: (name) => "assistants." + name + ".helpFace" },
];

const $ = (id) => document.getElementById(id);
const GAME_DEFAULT = "Padrão do jogo";
let defaults;           // the game's own configuration, read once
let config;             // what is being edited; may hold invalid values while typing
let published = [];     // [{ name, studyCode, configVersion }]
let changed = false;    // edited since it was last published or downloaded

// ---------------------------------------------------------------------------
// Paths like "phases.0.end.seconds"
// ---------------------------------------------------------------------------

const read = (source, path) => path.split(".").reduce((value, key) => value?.[key], source);

function write(path, value) {
  const keys = path.split(".");
  const last = keys.pop();
  keys.reduce((target, key) => target[key], config)[last] = value;
}

const defaultAt = (path) => path.startsWith("phases.")
  // Every phase of the default is the same, and the session may have more phases than it.
  ? read(defaults, path.replace(/^phases\.\d+/, "phases.0"))
  : read(defaults, path);

// ---------------------------------------------------------------------------
// Building the tables
// ---------------------------------------------------------------------------

function element(tag, properties = {}, ...children) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}

function headerRow(first, columns) {
  return element("thead", {}, element("tr", {}, element("th", { scope: "col", textContent: first }),
    ...columns.map((column) => element("th", { scope: "col" }, column.title,
      ...(column.unit ? [element("small", { textContent: column.unit })] : [])))));
}

function input(column, path, label) {
  let node;
  if (column.kind === "face") {
    node = element("select", {}, ...FACES.map(([value, text]) => element("option", { value, textContent: text })));
  } else if (column.kind === "help") {
    node = element("select", {}, ...HELP.map(([value, text]) => element("option", { value, textContent: text })));
  } else if (column.kind === "end") {
    node = element("select", {}, element("option", { value: "time", textContent: "tempo" }),
      element("option", { value: "score", textContent: "pontos" }));
  } else if (column.kind === "checkbox") {
    node = element("input", { type: "checkbox" });
  } else {
    node = element("input", { type: "text", inputMode: "decimal", autocomplete: "off", placeholder: column.empty ?? "" });
    node.dataset.number = column.percent ? "percent" : "";
  }
  node.dataset.path = path;
  node.setAttribute("aria-label", label);
  return node;
}

function buildAssistants() {
  const names = assistantNames(config);
  $("assistants").replaceChildren(headerRow("Nome", [...ASSISTANT_COLUMNS, { title: "Perfil", unit: "calculado" }]), element("tbody", {},
    ...names.map((name) => element("tr", {}, nameCell(name),
      ...ASSISTANT_COLUMNS.map((column) => element("td", {}, input(column, column.path(name), name + ", " + column.title),
        ...(column.suggestion ? [suggestionButton(name)] : []))), profileCell(name)))));
}

/** Only to read: where the helper stands among the ones of the main data collection. */
function profileCell(name) {
  const bar = element("span", { className: "profile-bar" },
    ...SCALE.marks.map((mark) => {
      const line = element("i", { title: mark.name });
      line.style.left = mark.percent + "%";
      return line;
    }), element("b"));
  bar.style.setProperty("--detractor", SCALE.detractorEnd + "%");
  bar.style.setProperty("--facilitator", SCALE.facilitatorStart + "%");
  bar.setAttribute("role", "img");
  const cell = element("td", { className: "profile" }, element("span", { className: "profile-text" }), bar, element("small"));
  cell.dataset.profile = name;
  return cell;
}

/** The helpers of the game have only the name. A new one also has the outfit and two buttons. */
function nameCell(name) {
  const cell = element("th", { scope: "row" }, name);
  const { outfit } = config.assistants[name];
  if (!outfit) return cell;

  const picture = element("span", { className: "outfit", role: "img", title: describeOutfit(outfit) });
  picture.setAttribute("aria-label", describeOutfit(outfit));
  picture.style.setProperty("--hat", outfit.hat);
  picture.style.setProperty("--clothes", outfit.clothes);
  const redraw = element("button", { type: "button", className: "link-button", textContent: "sortear cores" });
  redraw.setAttribute("aria-label", "Sortear outras cores para " + name);
  redraw.addEventListener("click", () => {
    const others = assistantNames(config).filter((other) => other !== name).map((other) => config.assistants[other].outfit);
    config.assistants[name].outfit = drawOutfit(others, config.assistants[name].outfit);
    rebuildAssistants();
    [...document.querySelectorAll("#assistants .link-button")].find((node) => node.ariaLabel === redraw.ariaLabel)?.focus();
  });
  const remove = element("button", { type: "button", className: "link-button", textContent: "tirar" });
  remove.setAttribute("aria-label", "Tirar " + name);
  remove.addEventListener("click", () => {
    delete config.assistants[name];
    delete config.gamesPerAssistant[name];
    rebuildAssistants();
    $("new-assistant").focus();
  });
  cell.prepend(picture);
  cell.append(element("span", { className: "name-buttons" }, redraw, remove));
  return cell;
}

function rebuildAssistants() {
  buildAssistants();
  edited();
}

function addAssistant(event) {
  event.preventDefault();
  const name = $("new-assistant").value.trim().replace(/\s+/g, " ");
  const names = assistantNames(config);
  const problem = names.length >= MAX_ASSISTANTS ? "o máximo é " + MAX_ASSISTANTS + " ajudantes" : nameProblem(name, names);
  $("new-assistant-problem").textContent = problem ? "Não deu para adicionar: " + problem + "." : "";
  $("new-assistant-problem").hidden = !problem;
  if (problem) return $("new-assistant").focus();

  // The values of Carlos, the middle one of the five, and no games yet, so that the sum is the same.
  config.gamesPerAssistant[name] = 0;
  config.assistants[name] = { ...structuredClone(defaults.assistants.Carlos),
    outfit: drawOutfit(names.map((other) => config.assistants[other].outfit)) };
  $("new-assistant").value = "";
  rebuildAssistants();
  document.querySelector('[data-path="gamesPerAssistant.' + name + '"]').select();
}

/** Beside the chopping time: writes the one that goes with the speed, only when it is pressed. */
function suggestionButton(name) {
  const node = element("button", { type: "button", className: "suggestion" });
  node.dataset.suggestion = name;
  node.addEventListener("click", () => {
    write("assistants." + name + ".chopSeconds", suggestedChopSeconds(config.assistants[name].speed));
    edited();
    document.querySelector('[data-path="assistants.' + name + '.chopSeconds"]').focus();
  });
  return node;
}

function buildPhases() {
  const row = (label, path, phase) => {
    const line = element("tr", {}, element("th", { scope: "row", textContent: label }));
    for (const column of PHASE_COLUMNS) {
      const field = column.kind === "end" ? "end.type" : column.path(phase);
      const cell = element("td", {}, input(column, path + "." + field, label + ", " + column.title));
      if (column.needsExpiration) cell.dataset.expiration = path;
      if (column.needsLettuce) cell.firstChild.dataset.lettuce = path;
      if (column.needsAssistant) cell.firstChild.dataset.assisted = path;
      line.append(cell);
    }
    return line;
  };
  const all = element("tr", { className: "all" }, element("th", { scope: "row", textContent: "Todas" }));
  PHASE_COLUMNS.forEach((column, i) => {
    const node = input(column, "", "Todas as fases, " + column.title);
    delete node.dataset.path;
    node.dataset.all = i;
    if (node.tagName === "SELECT") node.prepend(element("option", { value: "", textContent: "vários", disabled: true, hidden: true }));
    all.append(element("td", {}, node));
  });
  // The same fields of the row "Todas", also in the step "Mudanças no Ambiente".
  $("lettuce").dataset.all = PHASE_COLUMNS.findIndex((column) => column.title === "Alface");
  $("lettuce-points").dataset.all = PHASE_COLUMNS.findIndex((column) => column.needsLettuce);
  $("chef-delivery").dataset.all = PHASE_COLUMNS.findIndex((column) => column.title === "Entrega do lado do cozinheiro");
  $("phases").replaceChildren(headerRow("Fase", PHASE_COLUMNS), element("tbody", {},
    row("Treino", "training", config.training), all,
    ...config.phases.map((phase, i) => row(String(i + 1), "phases." + i, phase))));
}

// ---------------------------------------------------------------------------
// Showing the values
// ---------------------------------------------------------------------------

function show(node, value) {
  if (node.type === "checkbox") node.checked = value === true;
  else if (!("number" in node.dataset)) node.value = value ?? "";
  // Don't fight the typing, and keep on the screen what was typed and isn't a number.
  else if (node === document.activeElement || Number.isNaN(value)) return;
  else node.value = showNumber(node.dataset.number === "percent" && typeof value === "number" ? Number((value * 100).toFixed(4)) : value);
}

const showNumber = (value) => String(value ?? "").replace(".", ",");

/** "with", "perfect" or "alone". */
const helpIn = (phase) => !phase.hasAssistant ? "alone" : phase.perfectAssistant ? "perfect" : "with";

function refresh() {
  for (const node of document.querySelectorAll("[data-path]")) {
    const path = node.dataset.path;
    const isHelp = path.endsWith(".hasAssistant");
    const valueIn = (readAt) => isHelp ? helpIn(readAt(path.replace(/\.hasAssistant$/, ""))) : readAt(path);
    const value = valueIn((at) => read(config, at));
    show(node, value);
    // A new helper has no default to differ from.
    const isNew = /^(gamesPerAssistant|assistants)\./.test(path) && !ASSISTANTS.includes(path.split(".")[1]);
    if (node.closest("table")) node.parentElement.classList.toggle("changed", !isNew && value !== valueIn(defaultAt));
  }
  for (const node of document.querySelectorAll("[data-all]")) {
    const column = PHASE_COLUMNS[node.dataset.all];
    const values = config.phases.map((phase) => column.kind === "end" ? phase.end.type
      : column.kind === "help" ? helpIn(phase) : read(phase, column.path(phase)));
    // 60 seconds and 60 points are not the same thing.
    const same = values.every((value) => value === values[0]) &&
      (column.kind === "end" || new Set(config.phases.map((phase) => column.path(phase))).size === 1);
    if (node.type === "checkbox") node.indeterminate = !same;
    else if ("number" in node.dataset) node.placeholder = same ? column.empty ?? "" : "vários";
    show(node, same ? values[0] : undefined);
  }
  for (const node of document.querySelectorAll("[data-suggestion]")) {
    const { speed, chopSeconds } = config.assistants[node.dataset.suggestion];
    const seconds = suggestedChopSeconds(speed);
    node.hidden = seconds === null || seconds === chopSeconds;
    node.textContent = "usar " + showNumber(seconds);
    node.setAttribute("aria-label", "Usar " + showNumber(seconds) + " s no corte de " + node.dataset.suggestion + ", conforme a velocidade");
  }
  for (const cell of document.querySelectorAll("[data-profile]")) {
    const [text, bar, outside] = cell.children;
    const profile = profileOf(config.assistants[cell.dataset.profile]);
    text.textContent = profile ? showScore(profile.score) + " " + profile.group : "";
    bar.hidden = !profile;
    bar.setAttribute("aria-label", profile?.place ?? "");
    bar.title = profile?.place ?? "";
    bar.style.setProperty("--here", (profile?.percent ?? 0) + "%");
    outside.textContent = profile?.outside ? profile.place : "";
  }
  for (const cell of document.querySelectorAll("[data-expiration]")) {
    cell.classList.toggle("unused", read(config, cell.dataset.expiration).expiration.enabled !== true);
  }
  // Without lettuce its points are not in the file, so there is nothing to fill in.
  for (const node of document.querySelectorAll("[data-lettuce]")) {
    node.disabled = read(config, node.dataset.lettuce).lettuce !== true;
  }
  // Without a helper, the passage is always open and there is no speed to set.
  for (const node of document.querySelectorAll("[data-assisted]")) {
    const phase = read(config, node.dataset.assisted);
    node.disabled = !phase.hasAssistant;
    if ("number" in node.dataset) node.placeholder = { with: "própria", perfect: "4", alone: "" }[helpIn(phase)];
  }
  for (const node of document.querySelectorAll("[data-all]")) {
    const column = PHASE_COLUMNS[node.dataset.all];
    if (column.needsLettuce) node.disabled = !config.phases.some((phase) => phase.lettuce);
    if (column.needsAssistant) node.disabled = !config.phases.some((phase) => phase.hasAssistant);
  }
  $("add-assistant").disabled = assistantNames(config).length >= MAX_ASSISTANTS;
  $("panel-size").disabled = config.lastDeliveriesPanel.enabled !== true;
  if ($("phase-count") !== document.activeElement) $("phase-count").value = config.phases.length;
  refreshTicket();
}

function refreshTicket() {
  const { problems, warnings } = check(config);
  for (const problem of problems) if (problem.path === "studyCode") problem.message = "escreva um nome";
  if (config.configVersion === 0) {
    problems.push({ path: "configVersion", label: describe("configVersion"), message: "comece do 1; o 0 é o padrão do jogo" });
  }
  const name = config.studyCode ? nameOf(config) : "";
  $("file-name").textContent = name || "sem nome";
  const taken = isPublished(name);
  if (taken) {
    warnings.unshift("Esta já está publicada e não muda mais. Se você mudar algum valor, ela vira a de número " +
      nextVersion(config.studyCode) + ".");
  }

  for (const node of document.querySelectorAll("[aria-invalid]")) node.removeAttribute("aria-invalid");
  for (const { path } of problems) {
    const fields = path === "gamesPerAssistant"
      ? document.querySelectorAll('[data-path^="gamesPerAssistant."]') : [fieldOf(path)].filter(Boolean);
    for (const field of fields) field.setAttribute("aria-invalid", "true");
  }

  const byTime = [config.training, ...config.phases].filter((phase) => phase.end.type === "time");
  const byScore = config.phases.length + 1 - byTime.length;
  const seconds = byTime.reduce((total, phase) => total + (Number(phase.end.seconds) || 0), 0);
  const alone = config.phases.filter((phase) => !phase.hasAssistant).length;
  const games = assistantNames(config).reduce((total, assistant) => total + (Number(config.gamesPerAssistant[assistant]) || 0), 0);
  $("summary").replaceChildren(...[
    ["Fases", "treino + " + config.phases.length + (alone ? ", " + alone + " sem ajudante" : "")],
    ["Tempo jogando", duration(seconds) + (byScore ? " + " + byScore + " por pontos" : "")],
    ["Jogos", games + " de " + (config.phases.length - alone)],
  ].flatMap(([term, text]) => [element("dt", { textContent: term }), element("dd", { textContent: text })]));

  const list = (className, title, items) => items.length
    ? [element("div", { className }, element("p", { textContent: title }), element("ul", {}, ...items))] : [];
  $("checks").replaceChildren(
    ...(problems.length ? [] : [element("p", { className: "ok", textContent: "Tudo certo para o jogo." })]),
    ...list("problems", problems.length === 1 ? "Falta corrigir 1 coisa" : "Falta corrigir " + problems.length + " coisas",
      problems.map((problem) => {
        const button = element("button", { type: "button" }, element("b", { textContent: problem.label }), ": " + problem.message);
        button.addEventListener("click", () => fieldOf(problem.path)?.focus());
        return element("li", {}, button);
      })),
    ...list("warnings", "Vale conferir", grouped(warnings).map((text) => element("li", { textContent: text }))));
  $("publish").disabled = taken || problems.length > 0;
  // Less strict than publishing: a published one can be tested again, and a name isn't needed.
  $("test-draft").disabled = check(draftOf(config)).problems.length > 0;
  $("download").disabled = problems.length > 0;
}

/** "Fase 1: x" and "Fase 2: x" become "Fases 1, 2: x". */
function grouped(warnings) {
  const phases = new Map();
  for (const text of warnings) {
    const [, number, message] = text.match(/^Fase (\d+): (.*)$/) ?? [null, null, text];
    phases.set(message, [...(phases.get(message) ?? []), ...(number ? [number] : [])]);
  }
  return [...phases].map(([message, numbers]) => numbers.length === 0 ? message
    : (numbers.length === 1 ? "Fase " : "Fases ") + numbers.join(", ") + ": " + message);
}

function fieldOf(path) {
  if (path === "studyCode") return $("author");
  if (path === "gamesPerAssistant") path = "gamesPerAssistant.Ana";
  if (path === "phases") return $("phase-count");
  return document.querySelector('[data-path="' + path + '"]');
}

function duration(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);
  return (minutes ? minutes + " min" : "") + (minutes && rest ? " " : "") + (rest || !minutes ? rest + " s" : "");
}

// ---------------------------------------------------------------------------
// Editing
// ---------------------------------------------------------------------------

/** What was typed. Text that isn't a number stays invalid, so that the check reports it. */
function valueOf(node) {
  if (node.type === "checkbox") return node.checked;
  if (!("number" in node.dataset)) return node.value;
  const text = node.value.trim();
  if (text === "") return null;
  // Not a number field of the browser: with some languages it reads "4,5" as 45.
  const value = /^-?\d+([.,]\d+)?$/.test(text) ? Number(text.replace(",", ".")) : NaN;
  return node.dataset.number === "percent" ? Number((value / 100).toPrecision(12)) : value;
}

function setEndType(phase, type) {
  if (phase.end.type === type) return;
  phase.end = type === "score"
    ? { type, targetScore: 5 * (phase.pointsPerPlate || defaults.phases[0].pointsPerPlate) }
    : { type, seconds: defaults.phases[0].end.seconds };
}

/** A phase that had no helper goes back to the closed passage of the game. */
function setHelp(phase, help) {
  if (help === "alone") {
    Object.assign(phase, { hasAssistant: false, perfectAssistant: false, openPassage: true, assistantSpeed: null });
    return;
  }
  if (!phase.hasAssistant) phase.openPassage = false;
  Object.assign(phase, { hasAssistant: true, perfectAssistant: help === "perfect" });
}

/** The points go in the file only with the lettuce on. */
function setLettuce(phase, on) {
  phase.lettuce = on;
  if (on) phase.lettucePoints ??= LETTUCE_POINTS;
  else delete phase.lettucePoints;
}

function onEdit(event) {
  const node = event.target;
  if (!config || node.closest("dialog")) return;
  if (node.id === "author") {
    config.studyCode = toCode(node.value);
    config.configVersion = nextVersion(config.studyCode);
  } else if (node.id === "phase-count") {
    const count = valueOf(node);
    if (!Number.isInteger(count) || count < 1 || count > 50) return;
    while (config.phases.length > count) config.phases.pop();
    while (config.phases.length < count) {
      const next = structuredClone(config.phases.at(-1));
      next.index = config.phases.length + 1;
      config.phases.push(next);
    }
    buildPhases();
  } else if (node.dataset.all !== undefined) {
    const column = PHASE_COLUMNS[node.dataset.all];
    const value = valueOf(node);
    config.phases.forEach((phase, i) => {
      if (column.kind === "end") setEndType(phase, value);
      else if (column.kind === "help") setHelp(phase, value);
      else if (column.needsAssistant && !phase.hasAssistant) return;
      else if (column.path(phase) === "lettuce") setLettuce(phase, value);
      else if (column.needsLettuce && !phase.lettuce) return;
      else write("phases." + i + "." + column.path(phase), value);
    });
    if (column.kind === "end") rebuildPhases('[data-all="' + node.dataset.all + '"]');
  } else if (node.dataset.path?.endsWith("end.type")) {
    setEndType(read(config, node.dataset.path.replace(/\.end\.type$/, "")), node.value);
    rebuildPhases('[data-path="' + node.dataset.path + '"]');
  } else if (node.dataset.path?.endsWith(".hasAssistant")) {
    setHelp(read(config, node.dataset.path.replace(/\.hasAssistant$/, "")), node.value);
  } else if (node.dataset.path?.endsWith(".lettuce")) {
    setLettuce(read(config, node.dataset.path.replace(/\.lettuce$/, "")), node.checked);
  } else if (node.dataset.path) {
    write(node.dataset.path, valueOf(node));
  } else {
    return;
  }
  edited();
}

function edited() {
  changed = true;
  refresh();
}

/** A published configuration never changes: a change in its values is the next number. */
function leavePublished(event) {
  const isName = event.target.id === "author" || event.target.dataset.path === "configVersion";
  if (!isName && isPublished(nameOf(config))) config.configVersion = nextVersion(config.studyCode);
}

/** The end column changes what the next one writes, so the rows are built again. */
function rebuildPhases(focused) {
  buildPhases();
  $("phases").querySelector(focused)?.focus();
}

/** "from" is what the first step says that was loaded. */
function edit(source, { author = "", version = 1, from = GAME_DEFAULT } = {}) {
  config = withNewFields(structuredClone(source));
  config.studyCode = toCode(author);
  config.configVersion = version;
  $("author").value = author;
  $("loaded").textContent = from;
  $("file-problems").hidden = true;
  changed = false;
  buildAssistants();
  buildPhases();
  refresh();
}

const isPublished = (name) => published.some((item) => item.name === name);

const nextVersion = (code) =>
  Math.max(0, ...published.filter((item) => item.studyCode === code).map((item) => item.configVersion)) + 1;

const canDiscard = () => !changed || confirm("Descartar o que você mudou e ainda não publicou?");

// ---------------------------------------------------------------------------
// Published configurations
// ---------------------------------------------------------------------------

async function fetchJson(address) {
  const response = await fetch(address, { cache: "no-cache" });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return parse(await response.text());
}

async function loadPublished() {
  try {
    published = await listPublished();
    showListError(false);
  } catch (error) {
    console.error("lista", error);
    showListError(true);
  }
  showPublished("");
}

/** The list is in two places: to take a link, and to load in the first step. */
function showListError(failed) {
  for (const node of document.querySelectorAll(".published-error")) node.hidden = !failed;
}

function showPublished(chosen) {
  const fill = (list, value) => {
    list.replaceChildren(element("option", { value: "", textContent: GAME_DEFAULT }),
      ...published.map((item) => element("option", { value: item.name, textContent: item.name })));
    list.value = value;
  };
  fill($("published"), chosen);
  fill($("base"), $("base").value);
  showLinks();
}

function showLinks() {
  const name = $("published").value;
  $("participant-buttons").hidden = !name;
  $("participant-hint").textContent = name
    ? "Abre a sessão completa com esta configuração, sem o botão de teste."
    : "Escolha uma configuração na lista. O padrão do jogo sempre mostra o botão de teste.";
  if (name) $("play").href = participantLink(name);
  $("play-test").href = testLink(name);
  $("play-test").textContent = name ? "Testar a publicada" : "Testar o padrão do jogo";
}

/** Opens the game with what is on the screen. Each click replaces the draft before it. */
function testDraft() {
  try {
    saveDraft(localStorage, config);
  } catch (error) {
    console.error("rascunho", error);
    return toast("Este navegador não deixou guardar o rascunho. Tente fora da janela anônima.");
  }
  open(DRAFT_LINK, "_blank", "noopener");
}

async function copy(link, message) {
  try {
    await navigator.clipboard.writeText(link);
    toast(message);
  } catch {
    prompt("Copie o link:", link);
  }
}

function toast(text) {
  const node = $("toast");
  node.textContent = text;
  // Opened again each time, so that it stays above a dialog that opened after it.
  node.hidePopover();
  node.showPopover();
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => node.hidePopover(), 4000);
}

// ---------------------------------------------------------------------------
// Publishing
// ---------------------------------------------------------------------------

// Kept only while the page is open, so that the second configuration doesn't ask again.
let password = "";

function openPublish() {
  $("publish-name").textContent = nameOf(config);
  $("publish-error").hidden = true;
  $("password").value = password;
  $("publish-form").hidden = false;
  $("publish-done").hidden = true;
  $("publish-dialog").showModal();
}

async function confirmPublish(event) {
  event.preventDefault();
  const button = $("publish-confirm");
  button.disabled = true;
  $("publish-error").hidden = true;
  try {
    const name = await publish(toText(config), $("password").value);
    password = $("password").value;
    changed = false;
    if (!isPublished(name)) published.unshift(fromName(name));
    showPublished(name);
    refresh();
    showDone(name);
  } catch (error) {
    $("publish-error").textContent = error.message;
    $("publish-error").hidden = false;
  }
  button.disabled = false;
}

/** Both links, to copy, as soon as it is published. */
function showDone(name) {
  $("done-name").textContent = name;
  $("done-link").textContent = participantLink(name);
  $("done-test-link").textContent = testLink(name);
  $("done-play-test").href = testLink(name);
  $("publish-form").hidden = true;
  $("publish-done").hidden = false;
  $("done-copy").focus();
}

// ---------------------------------------------------------------------------
// The entry and its two paths. The address has the one on the screen, so the browser's Back works.
// ---------------------------------------------------------------------------

function showView() {
  const wanted = location.hash.slice(1);
  const view = ["pronta", "nova"].includes(wanted) ? wanted : "";
  for (const node of document.querySelectorAll("[data-view]")) node.hidden = !node.dataset.view.split(" ").includes(view);
  document.body.dataset.at = view;
}

/** Also takes the keyboard and the screen reader to the new view. */
function changeView() {
  showView();
  const title = document.querySelector("section[data-view]:not([hidden]) h2");
  title.tabIndex = -1;
  title.focus({ preventScroll: true });
  scrollTo(0, 0);
}

// ---------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------

const copyParticipant = () => copy(participantLink($("published").value), "Link do participante copiado.");
const copyTest = () => copy(testLink($("published").value), "Link de teste copiado. Não mande ao participante.");

// Fields that change nothing in the configuration by themselves.
const NOT_VALUES = ["published", "base", "open-file", "new-assistant"];

function connect() {
  addEventListener("hashchange", changeView);
  document.addEventListener("input", (event) => {
    if (config && event.target.closest("main") && !NOT_VALUES.includes(event.target.id)) leavePublished(event);
    onEdit(event);
  });
  const profile = explainProfile();
  $("profile-rule").textContent = profile.rule;
  $("profile-details").textContent = profile.details;
  $("new-assistant-form").addEventListener("submit", addAssistant);
  $("published").addEventListener("change", showLinks);
  for (const id of ["copy-link", "done-copy"]) $(id).addEventListener("click", copyParticipant);
  for (const id of ["copy-test-link", "done-copy-test"]) $(id).addEventListener("click", copyTest);

  $("test-draft").addEventListener("click", testDraft);
  $("publish").addEventListener("click", openPublish);
  $("publish-form").addEventListener("submit", confirmPublish);
  for (const id of ["publish-cancel", "done-close"]) $(id).addEventListener("click", () => $("publish-dialog").close());

  $("load-base").addEventListener("click", async () => {
    const name = $("base").value;
    if (!defaults || !canDiscard()) return;
    if (!name) {
      edit(defaults);
      return toast("Carregado o padrão do jogo.");
    }
    try {
      const source = parse(await readPublished(name));
      edit(source, { author: source.studyCode, version: nextVersion(source.studyCode), from: name });
      toast("Carregada, com um número novo.");
    } catch (error) {
      console.error(name, error);
      toast("Não consegui abrir essa configuração. Tente de novo.");
    }
  });

  $("open-file").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    event.target.value = ""; // so that the same file can be opened again
    if (!file || !canDiscard()) return;
    try {
      const source = parse(await file.text());
      // Wrong values can be fixed in the form; a missing or unknown field can't.
      const problems = check(source).problems.filter((problem) => problem.structural);
      if (problems.length) throw new Error(problems.map((problem) => problem.label + ": " + problem.message).join("\n"));
      edit(source, { author: source.studyCode, version: source.configVersion, from: file.name });
    } catch (error) {
      $("file-problems").textContent = "Não dá para abrir " + file.name + ".\n" + error.message;
      $("file-problems").hidden = false;
    }
  });

  $("download").addEventListener("click", () => {
    const address = URL.createObjectURL(new Blob([toText(config)], { type: "application/json" }));
    element("a", { href: address, download: nameOf(config) + ".json" }).click();
    setTimeout(() => URL.revokeObjectURL(address), 1000);
    changed = false;
  });

  $("restart").addEventListener("click", () => { if (canDiscard()) edit(defaults); });
  addEventListener("beforeunload", (event) => { if (changed) event.preventDefault(); });
}

async function start() {
  showView();
  connect();
  try {
    defaults = await fetchJson("padrao.json");
  } catch (error) {
    console.error("padrao.json", error);
    $("file-problems").textContent = "Não consegui carregar os valores padrão. Recarregue a página para tentar de novo.";
    $("file-problems").hidden = false;
    $("test-draft").disabled = true;
    $("publish").disabled = true;
    $("download").disabled = true;
    return;
  }
  edit(defaults);
  await loadPublished();
  refresh();
}

start();
