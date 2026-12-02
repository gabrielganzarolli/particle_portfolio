import test from 'node:test';
import assert from 'node:assert/strict';
import { clickAction } from './clickRules.js';

const base = { onName: false, reducedMotion: false, gameActive: false };
const s = (o) => ({ ...base, ...o });

test('click on the name starts the game', () => {
  assert.equal(clickAction(s({ onName: true })), 'startGame');
});

test('click elsewhere does nothing', () => {
  assert.equal(clickAction(s({})), 'none');
});

test('reduced motion: no game, the click does nothing', () => {
  assert.equal(clickAction(s({ onName: true, reducedMotion: true })), 'none');
});

test('gameActive always ignores clicks', () => {
  assert.equal(clickAction(s({ onName: true, gameActive: true })), 'none');
});
