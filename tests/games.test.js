import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/games/roulette.js';
import * as BJ from '../src/games/blackjack.js';
import * as CF from '../src/games/coinflip.js';

test('roulette : rouge gagne sur 1, perd sur 2', () => {
  assert.equal(R.payout('rouge', 1), 2);
  assert.equal(R.payout('rouge', 2), 0);
});
test('roulette : noir perd sur 0', () => {
  assert.equal(R.payout('noir', 0), 0);
});
test('roulette : numéro exact x36', () => {
  assert.equal(R.payout('17', 17), 36);
  assert.equal(R.payout('17', 18), 0);
});
test('blackjack : As + Roi = 21', () => {
  assert.equal(BJ.value([{r:'A',s:'♠'},{r:'K',s:'♥'}]), 21);
});
test('blackjack : As + As + 9 = 21', () => {
  assert.equal(BJ.value([{r:'A',s:'♠'},{r:'A',s:'♥'},{r:'9',s:'♦'}]), 21);
});
test('blackjack : As + As + 9 + 9 = 20 (bust évité)', () => {
  assert.equal(BJ.value([{r:'A',s:'♠'},{r:'A',s:'♥'},{r:'9',s:'♦'},{r:'9',s:'♣'}]), 20);
});
test('coinflip : toujours pile ou face', () => {
  for (let i = 0; i < 100; i++) assert.ok(['pile','face'].includes(CF.flip()));
});