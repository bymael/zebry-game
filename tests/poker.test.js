import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as PK from '../src/games/poker.js';

const c = (r, s) => ({ r, s });

test('quinte flush > carré', () => {
  const qf = PK.evaluate5([c('5','♠'),c('6','♠'),c('7','♠'),c('8','♠'),c('9','♠')]);
  const carre = PK.evaluate5([c('A','♠'),c('A','♥'),c('A','♦'),c('A','♣'),c('2','♠')]);
  assert.equal(PK.compare(qf, carre), 1);
});
test('carré > full', () => {
  const carre = PK.evaluate5([c('A','♠'),c('A','♥'),c('A','♦'),c('A','♣'),c('2','♠')]);
  const full = PK.evaluate5([c('K','♠'),c('K','♥'),c('K','♦'),c('Q','♣'),c('Q','♠')]);
  assert.equal(PK.compare(carre, full), 1);
});
test('couleur > quinte', () => {
  const couleur = PK.evaluate5([c('2','♠'),c('5','♠'),c('8','♠'),c('J','♠'),c('K','♠')]);
  const quinte = PK.evaluate5([c('5','♠'),c('6','♥'),c('7','♦'),c('8','♣'),c('9','♠')]);
  assert.equal(PK.compare(couleur, quinte), 1);
});
test('égalité de hauteur', () => {
  const a = PK.evaluate5([c('A','♠'),c('K','♥'),c('Q','♦'),c('J','♣'),c('9','♠')]);
  const b = PK.evaluate5([c('A','♥'),c('K','♦'),c('Q','♣'),c('J','♠'),c('9','♥')]);
  assert.equal(PK.compare(a, b), 0);
});