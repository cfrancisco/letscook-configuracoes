// The links of the game. ProtocolLink.cs, in the game, reads them.
export const GAME = "https://cfrancisco.github.io/LetCook/";

/**
 * The participant's link. Null without a name: the game without a configuration always shows the
 * test button, so there is no link of it to send to a participant.
 */
export const participantLink = (name) => name ? GAME + "?config=" + encodeURIComponent(name) : null;

/** The researcher's link: it has the button "Iniciar fase aleatória", and its sessions are marked as test. */
export const testLink = (name) => name ? participantLink(name) + "&teste=1" : GAME + "?teste=1";

/** Opens what draft.js left in this browser. In any other, the game says so and doesn't start. */
export const DRAFT_LINK = GAME + "?config=rascunho";
