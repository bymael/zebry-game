import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as FA from '../src/games/fourAlign.js';

test('drop tombe au fond', () => {
  const b = FA.newBoard();
  assert.equal(FA.drop(b, 0, 1), 5);
  assert.equal(b[5][0], 1);
});

test('drop colonne pleine renvoie -1', () => {
  const b = FA.newBoard();
  for (let i = 0; i < 6; i++) FA.drop(b, 0, 1);
  assert.equal(FA.drop(b, 0, 2), -1);
});

test('victoire horizontale', () => {
  const b = FA.newBoard();
  for (let c = 0; c < 4; c++) FA.drop(b, c, 1);
  assert.equal(FA.checkWin(b, 1), true);
  assert.equal(FA.checkWin(b, 2), false);
});

test('victoire verticale', () => {
  const b = FA.newBoard();
  for (let k = 0; k < 4; k++) FA.drop(b, 0, 1);
  assert.equal(FA.checkWin(b, 1), true);
});

test('pas de victoire avec 3', () => {
  const b = FA.newBoard();
  for (let c = 0; c < 3; c++) FA.drop(b, c, 1);
  assert.equal(FA.checkWin(b, 1), false);
});