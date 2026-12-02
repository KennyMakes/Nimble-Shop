function isPlayerOwnedCharacter(actor) {
  if (actor.type !== "character") return false;
  return game.users.some((user) => {
    if (!user.isGM) {
      return actor.testUserPermission(user, CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER);
    }
    return false;
  });
}
function getPlayerOwnedActors() {
  return game.actors.filter((actor) => isPlayerOwnedCharacter(actor));
}
// The storefront and GM relay both resolve world Actors by ID. Keep the list,
// selected actor and actual transaction target aligned; never use synthetic tokens.
function getShopEligibleActors(user) {
  if (!user) return [];
  return getPlayerOwnedActors().filter(actor => user.isGM || actor.testUserPermission(user, CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER));
}
function resolveEligibleActorForUser(user, requestedId = null) {
  const actors = getShopEligibleActors(user);
  const requested = actors.find(actor => actor.id === requestedId);
  if (requested) return requested;
  for (const token of globalThis.canvas?.tokens?.controlled ?? []) {
    const actor = token.actor;
    if (!actor || actor.isToken) continue;
    const match = actors.find(candidate => candidate.id === actor.id);
    if (match) return match;
  }
  return actors.find(actor => actor.getFlag(SHOP_MODULE_ID, "preferredShopActor") === true) ?? actors[0] ?? null;
}
