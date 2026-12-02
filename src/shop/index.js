function ensureModuleNamespace() {
  if (!game.nimbleShop) game.nimbleShop = {};
  return game.nimbleShop;
}
function registerShopApi() {
  const namespace = ensureModuleNamespace();
  namespace.shop = createShopApi();
}
function registerShopSheet() {
  const cfg = foundry.applications?.apps?.DocumentSheetConfig;
  if (!cfg) {
    console.warn(`${SHOP_MODULE_ID} | DocumentSheetConfig unavailable; shop sheet not registered.`);
    return;
  }
  cfg.registerSheet(foundry.documents.JournalEntry, SHOP_MODULE_ID, ShopApp, {
    label: "Nimble Shop",
    types: ["base"],
    makeDefault: false,
    canBeDefault: false,
    canConfigure: true
  });
}
function registerShopFeature() {
  Hooks.once("init", () => {
    registerShopSettings();
    registerShopApi();
    registerShopSheet();
    console.log(`${SHOP_MODULE_ID} | v0.2.5 initialized (Nimble 0.11+ direct currency fields).`);
  });
  Hooks.once("ready", () => {
    registerShopSocketRelay();
  });
}

