// "Testar antes de publicar": the game opens with what is on the screen. The page and the game are in
// the same address (cfrancisco.github.io), so they share the localStorage: the page leaves the draft
// there and the game reads it (config-link.js, in the game). Nothing goes to the server, and the link
// only works in this browser. Contract: contracts/protocol.md, in the game's repository.
import { toText } from "./protocol.js";

const KEY = "letscook-rascunho";

/** What is on the screen, as the game would read it. To test, it doesn't need a name yet. */
export const draftOf = (config) => config.studyCode ? config : { ...config, studyCode: "sem-nome" };

/** Replaces the draft before it. Throws when the browser doesn't let the page keep anything. */
export function saveDraft(storage, config, now = new Date()) {
  storage.setItem(KEY, JSON.stringify({ savedAt: now.toISOString(), text: toText(draftOf(config)) }));
}
