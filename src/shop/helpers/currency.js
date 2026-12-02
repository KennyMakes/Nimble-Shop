// Nimble 0.11+ exposes numeric denomination fields directly on the actor DataModel.
// Direct access also works when Foundry exposes system data through prototype getters.
function readActorCurrency(actor, denomination) {
  const value = actor?.system?.currency?.[denomination];
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}
function actorHasShopCurrency(actor) {
  return readActorCurrency(actor, "gp") !== null && readActorCurrency(actor, "sp") !== null;
}
function validateActorShopCurrency(actor) {
  return actorHasShopCurrency(actor) ? { ok: true } : {
    ok: false,
    code: "VALIDATION_FAILED",
    message: `${actor?.name ?? "Actor"} does not expose supported GP/SP currency fields. No transaction was performed.`,
    data: { actorId: actor?.id }
  };
}
function buildCurrencyUpdate(actor, totalSp) {
  if (!actorHasShopCurrency(actor)) throw new Error("Unsupported actor GP/SP currency schema; Nimble 0.11 or newer is required.");
  const { gp, sp } = spToGpSp(totalSp);
  // Copper is intentionally untouched: shop prices and payments use GP/SP.
  return { "system.currency.gp": gp, "system.currency.sp": sp };
}
async function persistActorShopCurrency(actor, totalSp) {
  const expected = spToGpSp(totalSp);
  await actor.update(buildCurrencyUpdate(actor, totalSp));
  const actual = actorFundsToGpSp(actor);
  if (!actorHasShopCurrency(actor) || actual.gp !== expected.gp || actual.sp !== expected.sp) {
    throw new Error(`GP/SP update did not persist for ${actor.name}. Expected ${expected.gp} GP ${expected.sp} SP; found ${actual.gp} GP ${actual.sp} SP.`);
  }
}
function actorFundsToSp(actor) {
  const { gp, sp } = actorFundsToGpSp(actor);
  return gp * GP_TO_SP + sp;
}
function actorFundsToGpSp(actor) {
  return {
    gp: readActorCurrency(actor, "gp") ?? 0,
    sp: readActorCurrency(actor, "sp") ?? 0
  };
}
function spToGpSp(totalSp) {
  const sanitized = Math.max(0, Math.floor(totalSp));
  return {
    gp: Math.floor(sanitized / GP_TO_SP),
    sp: sanitized % GP_TO_SP
  };
}
function formatNormalizedCurrency(totalSp) {
  const sanitized = Math.max(0, Math.floor(Number(totalSp) || 0));
  const { gp, sp } = spToGpSp(sanitized);
  if (gp > 0 && sp > 0) return `${gp} GP ${sp} SP`;
  if (gp > 0) return `${gp} GP`;
  if (sp > 0) return `${sp} SP`;
  return "0 GP";
}
function getNormalizedCurrencyParts(totalSp) {
  const sanitized = Math.max(0, Math.floor(Number(totalSp) || 0));
  const { gp, sp } = spToGpSp(sanitized);
  const parts = [];
  if (gp > 0 || sanitized === 0) parts.push({ kind: "gp", label: `${gp}`, ariaLabel: `${gp} GP` });
  if (sp > 0) parts.push({ kind: "sp", label: `${sp}`, ariaLabel: `${sp} SP` });
  return parts;
}
function formatCurrencyPills(totalSp, extraClass = "") {
  const parts = getNormalizedCurrencyParts(totalSp);
  const classes = ["shop-currency-stack", "shop-currency-stack--force-inline"];
  if (extraClass) classes.push(extraClass);
  return `<span class="${classes.join(" ")}">${parts.map((part) => `<span class="shop-currency-pill shop-currency-pill--${part.kind}" aria-label="${part.ariaLabel}" title="${part.ariaLabel}"><i class="fas fa-coins"></i><span>${part.label}</span></span>`).join("")}</span>`;
}
function parseNormalizedCurrencyInput(value, fallback = 0) {
  const fallbackSp = Math.max(0, Math.floor(Number(fallback) || 0));
  if (value == null) return fallbackSp;
  const raw = String(value).trim();
  if (!raw) return fallbackSp;
  const numeric = Number(raw);
  if (Number.isFinite(numeric)) return Math.max(0, Math.round(numeric * GP_TO_SP));
  let totalSp = 0;
  let matched = false;
  const pattern = /(\d+(?:\.\d+)?)\s*(gp|sp)\b/gi;
  for (const match of raw.matchAll(pattern)) {
    matched = true;
    const amount = Number(match[1]);
    if (!Number.isFinite(amount)) continue;
    totalSp += match[2].toLowerCase() === "gp" ? Math.round(amount * GP_TO_SP) : Math.round(amount);
  }
  return matched ? Math.max(0, totalSp) : fallbackSp;
}
function canAfford(actor, costSp) {
  if (!actorHasShopCurrency(actor) || !Number.isFinite(costSp) || costSp < 0) return false;
  return actorFundsToSp(actor) >= Math.floor(costSp);
}
async function subtractFunds(actor, costSp) {
  const validation = validateActorShopCurrency(actor);
  if (!validation.ok) return validation;
  const normalizedCost = Math.max(0, Math.floor(costSp));
  const currentTotalSp = actorFundsToSp(actor);
  if (currentTotalSp < normalizedCost) {
    return {
      ok: false,
      code: "INSUFFICIENT_FUNDS",
      message: `${actor.name} does not have enough funds.`,
      data: {
        actorId: actor.id,
        currentTotalSp,
        requestedCostSp: normalizedCost
      }
    };
  }
  const remainingSp = currentTotalSp - normalizedCost;
  const { gp, sp } = spToGpSp(remainingSp);
  try {
    await persistActorShopCurrency(actor, remainingSp);
    return {
      ok: true,
      code: "OK",
      message: `Subtracted ${normalizedCost} SP from ${actor.name}.`,
      data: {
        gp,
        sp,
        remainingSp
      }
    };
  } catch (error) {
    console.error(`${SHOP_MODULE_ID} | Failed to subtract funds`, error);
    return {
      ok: false,
      code: "UPDATE_FAILED",
      message: `Failed to subtract funds from ${actor.name}.`,
      data: {
        actorId: actor.id,
        requestedCostSp: normalizedCost,
        error
      }
    };
  }
}
async function addFunds(actor, amountSp) {
  const validation = validateActorShopCurrency(actor);
  if (!validation.ok) return validation;
  const normalizedAmount = Math.max(0, Math.floor(amountSp));
  const currentTotalSp = actorFundsToSp(actor);
  const newTotalSp = currentTotalSp + normalizedAmount;
  const { gp, sp } = spToGpSp(newTotalSp);
  try {
    await persistActorShopCurrency(actor, newTotalSp);
    return {
      ok: true,
      code: "OK",
      message: `Added ${normalizedAmount} SP to ${actor.name}.`,
      data: {
        gp,
        sp,
        totalSp: newTotalSp
      }
    };
  } catch (error) {
    console.error(`${SHOP_MODULE_ID} | Failed to add funds`, error);
    return {
      ok: false,
      code: "UPDATE_FAILED",
      message: `Failed to add funds to ${actor.name}.`,
      data: {
        actorId: actor.id,
        amountSp: normalizedAmount,
        error
      }
    };
  }
}

