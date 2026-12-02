import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx = vm.createContext({ GP_TO_SP: 10, SHOP_MODULE_ID: 'nimble-shop', console: { error() {} }, foundry: { utils: { getProperty() { throw new Error('Currency must not use generic property traversal'); } } } });
for (const file of ['helpers/currency.js', 'transactions/buy.js', 'transactions/sell.js']) vm.runInContext(readFileSync(new URL(`../src/shop/${file}`, import.meta.url), 'utf8'), ctx);
const makeActor = (currency, { ignore = false } = {}) => ({ id: 'a', name: 'Galen', system: { currency: structuredClone(currency) }, updates: [], async update(data) {
  this.updates.push({...data}); if (ignore) return this;
  for (const [path, amount] of Object.entries(data)) { const keys = path.split('.'); const key = keys.pop(); let obj = this; for (const part of keys) obj = obj[part]; if (typeof obj[key] !== 'number') throw new Error('Invalid currency update path'); obj[key] = amount; } return this;
} });
const legacy = (cp, sp, gp) => ({ cp: { label: 'cp', value: cp }, sp: { label: 'sp', value: sp }, gp: { label: 'gp', value: gp } });
for (const [label, initial, expectedPath, expectedBuy, expectedSell] of [
  ['Nimble 0.11 flat', { cp:3, sp:9, gp:188 }, 'system.currency.gp', { cp:3, sp:9, gp:186 }, { cp:3, sp:1, gp:187 }]
]) test(label + ': balance, buy, sell and copper preservation', async () => {
  const actor = makeActor(initial);
  assert.equal(ctx.actorFundsToSp(actor), 1889);
  assert.equal(ctx.actorFundsToGpSp(actor).gp, 188);
  assert.equal(ctx.actorFundsToGpSp(actor).sp, 9);
  assert.equal(ctx.canAfford(actor, 20), true);
  assert.equal((await ctx.subtractFunds(actor, 20)).ok, true);
  assert.deepEqual(actor.system.currency, expectedBuy);
  assert.equal(actor.updates[0][expectedPath], 186);
  assert.equal((await ctx.addFunds(actor, 2)).ok, true);
  assert.deepEqual(actor.system.currency, expectedSell);
});
test('zero-valued denominations are valid, change is made correctly', async () => {
  const a=makeActor({cp:3,sp:0,gp:1}); assert.equal((await ctx.subtractFunds(a,1)).ok,true); assert.deepEqual(a.system.currency,{cp:3,sp:9,gp:0});
});
test('insufficient funds do not write', async () => {
  const a=makeActor({cp:3,sp:0,gp:0}); assert.equal((await ctx.subtractFunds(a,1)).code,'INSUFFICIENT_FUNDS'); assert.equal(a.updates.length,0);
});
test('unrecognized schema blocks transactions before accessing shop or removing items', async () => {
  const a=makeActor({cp:3});
  assert.equal(ctx.canAfford(a,0),false);
  for (const fn of ['executeBuyTransaction','executeHiddenBuyTransaction','executeSpecialOrderTransaction','executeSellTransaction']) assert.equal((await ctx[fn](null,a,'item',1)).code,'VALIDATION_FAILED');
  assert.equal((await ctx.addFunds(a,2)).code,'VALIDATION_FAILED'); assert.equal(a.updates.length,0);
});
test('silently discarded document writes report failure for both debit and credit', async () => {
  const a=makeActor({cp:3,sp:9,gp:188},{ignore:true}); assert.equal((await ctx.subtractFunds(a,20)).code,'UPDATE_FAILED'); assert.equal((await ctx.addFunds(a,20)).code,'UPDATE_FAILED');
});

test('Foundry-style prototype getters expose live currency values', async () => {
  const a = makeActor({cp:3,sp:9,gp:188});
  const currency = a.system.currency;
  const model = Object.create({get currency() { return currency; }});
  delete a.system;
  Object.setPrototypeOf(a, {get system() { return model; }});
  assert.equal(ctx.actorFundsToSp(a),1889);
  assert.equal((await ctx.subtractFunds(a,20)).ok,true);
  assert.deepEqual(currency,{cp:3,sp:9,gp:186});
});
test('legacy currency is rejected rather than treated as supported', async () => {
  const a = makeActor(legacy(3,9,188));
  assert.equal(ctx.actorHasShopCurrency(a),false);
  assert.equal((await ctx.subtractFunds(a,20)).code,'VALIDATION_FAILED');
  assert.equal(a.updates.length,0);
});
