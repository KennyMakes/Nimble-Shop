# Changelog

## 0.2.5
- Require Foundry V14 and Nimble 0.11.0 or newer.
- Read and write native numeric GP/SP fields; preserve CP.
- Fix actor selection, currency display and transaction currency validation.
- Verify actor currency updates and add a read-only currency diagnostic.
- Maintainer confirmed the release tests in Foundry 14.367 / Nimble 0.11.1.

## 0.2.4 (unpublished intermediate build)
- Initial currency-schema compatibility hotfix and update validation; superseded by 0.2.5.

## 0.2.3
- Foundry V14 compatibility, DocumentSheetV2 and DialogV2 updates.
- Fix JournalEntry constructor handling, Buy/Sell independent scrolling and window resizing.
- Correct currency text parsing and remove source Item identity metadata when purchasing.
- See V14-COMPATIBILITY.md for development history.

## 0.1.0
- First public release of Nimble Shop.
- Journal-backed storefront sheet for Nimble in Foundry VTT v13.
- GM editor for stock, hidden stock, custom orders, presets, and economy settings.
- Player buy, sell, hidden buy, and special-order flows.
- GM socket relay support for player transactions.
- Closed-shop storefront lockout and transaction guards.
