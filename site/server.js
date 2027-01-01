// The server that keeps the published configurations. Contract: contracts/servidor.md, in the game's repository.
export const SERVER = "https://letscook.francisco-a-cabelo.workers.dev";

/** Calls the server and returns the text. Throws an Error with a message for the person. */
async function call(path, options) {
  let response;
  try {
    response = await fetch(SERVER + "/api/" + path, options);
  } catch {
    throw new Error("Não consegui falar com o servidor. Verifique a internet e tente de novo.");
  }
  const text = await response.text();
  if (response.ok) return text;
  let message;
  try {
    message = JSON.parse(text).erro;
  } catch { /* not an answer of the server: the daily limit, for example */ }
  throw new Error(message ?? "O servidor não conseguiu responder agora. Tente de novo mais tarde.");
}

/** "configuracao-adriana-piloto-2" is number 2 of "adriana-piloto". */
export function fromName(name) {
  const [, studyCode, version] = /^configuracao-(.+)-(\d+)$/.exec(name);
  return { name, studyCode, configVersion: Number(version) };
}

/** [{ name, studyCode, configVersion }], the newest first. */
export async function listPublished() {
  return JSON.parse(await call("configuracoes")).configs.map(({ name }) => fromName(name));
}

/** The text of a published configuration, exactly as it was published. */
export const readPublished = (name) => call("configuracoes/" + encodeURIComponent(name));

/** Publishes the text and returns the name. A published configuration never changes. */
export async function publish(text, password) {
  const answer = await call("configuracoes", {
    method: "POST",
    headers: { Authorization: "Bearer " + encodeURIComponent(password.trim()) },
    body: text,
  });
  return JSON.parse(answer).name;
}
