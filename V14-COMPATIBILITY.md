> Historical development notes. Current release: v0.2.5, Foundry V14 and Nimble 0.11.0+; the maintainer has confirmed the live release checklist on Foundry 14.367 / Nimble 0.11.1. Earlier compatibility statements below describe intermediate builds only.


## v0.2.1 hotfix — JournalEntry sheet constructor

- Fixed `Cannot assign to read only property 'pages' of object '#<JournalEntry>'` when opening a Nimble Shop journal.
- Root cause: the V14 `DocumentSheetV2` options object contains the live `JournalEntry` document. Passing that options object through `foundry.utils.mergeObject()` recursively traversed the document and attempted to overwrite its read-only `pages` collection.
- ShopApp now shallow-copies application options and passes the live journal document directly as the `document` option without deep-merging it.

# Nimble Shop 0.2.0 — Foundry V14 / Nimble 0.9 Compatibility Pass

This build is a compatibility update of the existing Nimble Shop module. It preserves the journal-backed shop data model and existing shop behavior rather than redesigning the module.

## Updated

- Raised Foundry compatibility from V13 to V14.
- Raised Nimble system requirement to `0.9.0-beta.2`.
- Migrated the shop Journal sheet shell to `HandlebarsApplicationMixin(DocumentSheetV2)`.
- Registered the shop through the V14 `DocumentSheetConfig` API using `foundry.documents.JournalEntry` and the JournalEntry `base` subtype.
- Migrated application refreshes from legacy `render(true)` calls to `render({ force: true })`.
- Removed the obsolete V1 `Dialog.confirm` fallbacks in GM workflows and use V14 `DialogV2`.
- Namespaced `fromUuid`, `JournalEntry`, and `ChatMessage` usage through the V14 Foundry API.
- Sanitized stored Item snapshots before creating purchased embedded Items so source `_id`, folder, sort, ownership, and `_stats` metadata are not reused.
- Fixed a malformed word-boundary character in the GP/SP currency text parser.

## Preserved

- Existing shop flags stored on JournalEntry documents.
- GP/SP actor currency paths.
- Nimble object `system.quantity` handling.
- Nimble object `system.price.value` / `system.price.denomination` handling.
- Stock, hidden inventory, special orders, presets, receipts, sellback, and transaction-history behavior.

## Verification performed outside Foundry

- Rebuilt `scripts/init.js` from all 20 source files.
- JavaScript syntax checks passed for the generated bundle and modified source files.
- `module.json` parses successfully.
- Static scan found no remaining legacy `render(true)`, V1 `Dialog.confirm`, global `fromUuid`, or double-wrapped `JournalEntrySheet` patterns.

## Live test checklist

Because a licensed Foundry V14 runtime is not available in this build environment, verify these in a copied/test world before using it on a live campaign:

1. Module enables without console errors.
2. A Journal Entry can select **Nimble Shop** from Sheet Configuration and opens the storefront.
3. GM editor opens, saves, closes, and warns about unsaved changes.
4. Importing items from Nimble compendia and World Items works.
5. Buying subtracts GP/SP, decrements stock, and adds/stacks the object Item on the hero.
6. Selling removes/decrements the hero Item and pays GP/SP.
7. Hidden inventory permissions work for the assigned actor.
8. Special orders can be placed and fulfilled.
9. Receipt whispers are visible to the appropriate player owner(s) and GM(s).
10. Existing V13-created shop Journal Entries retain their saved configuration and stock.


## v0.2.2 scrolling fix
- Declares the Buy and Sell list/detail panes as ApplicationV2 `PARTS.scrollable` regions.
- Adds nested-pane mouse-wheel forwarding so the outer Journal DocumentSheet cannot steal wheel input.
- Tracks pane scroll positions continuously and adds CSS scroll containment.


## v0.2.3 - Buy/Sell scroll container fix

- Converted the V14 shop window content into a constrained flex column.
- Ensured the storefront shell and Buy/Sell columns can shrink with `min-height: 0`.
- Changed the two pane grid to `minmax(0, 1fr)` rows and explicitly bounded both panes to the available height.
- Added a `ResizeObserver` fallback which recalculates the Buy/Sell column height whenever the ApplicationV2 window is resized.
- The left inventory list and right detail pane retain independent vertical scrolling and scroll-position restoration.


## v0.2.4 — Nimble 0.11 currency hotfix

- Reads and writes flat numeric `system.currency.gp` and `system.currency.sp` on Nimble 0.11+.
- Retains nested `system.currency.*.value` support for Nimble 0.10.
- Validates currency fields before a transaction and verifies balances after updates.
- Copper is preserved unchanged; shop prices remain GP/SP.
- Static and mock tests pass; live Foundry regression testing is still required for this hotfix.

## v0.2.5 — Nimble 0.11+ currency and actor selection

- Requires Nimble 0.11.0 or newer; uses direct numeric currency fields, not legacy nested fields or generic property traversal.
- Resolves the same eligible world actor for storefront selection and payments. Repairs stale selections and distinguishes unavailable currency from a real zero balance.
- Adds a read-only `game.nimbleShop.shop.inspectCurrency(actorId)` diagnostic and startup version marker.
- GP/SP pricing and copper preservation are unchanged. Live Foundry testing required.
