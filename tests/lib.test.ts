import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cliOriginFlag } from '../src/lib/origin';
import { describeKey, formatAction, KeycodeIndex, parseAction } from '../src/lib/action.ts';
import { halfShapes } from '../src/lib/geometry.ts';
import { record, redo, startHistory, undo } from '../src/lib/history.ts';
import { addLayer, keyAt, layersFromKeyboard, nextMacroId, removeLayer, removeMacro, setKey, swapKeys } from '../src/lib/keymap.ts';
import type { KeycodeInfo, Keymap } from '../src/lib/types.ts';

const info = (code: string, value: number, label: string, category = 'letters'): KeycodeInfo => ({
  code, value, label, category, aliases: [], legacy: [],
});
const index = new KeycodeIndex([
  info('KC_NO', 0, '✕', 'special'),
  info('KC_TRNS', 1, '▽', 'special'),
  info('KC_A', 4, 'A'),
  info('KC_EXLM', 0x21e, '!', 'symbols'),
]);

function blank(layers = 3): Keymap {
  let keymap: Keymap = { name: 't', layers: [] };
  for (let i = 0; i < layers; i++) keymap = addLayer(keymap, `L${i}`);
  return keymap;
}

test('actions survive a round trip', () => {
  for (const code of ['KC_A', 'LCTL(KC_A)', 'LSFT(LCTL(KC_A))', 'LGUI_T(KC_A)', 'LT(2,KC_A)', 'MO(1)', 'MACRO(M0)', '0x7820']) {
    assert.equal(formatAction(parseAction(code)), code);
  }
});

test('only plain keys can have a hold action', () => {
  assert.equal(index.canHold('KC_A'), true);
  assert.equal(index.canHold('KC_EXLM'), false);
  assert.equal(index.canHold('KC_TRNS'), false);
  assert.equal(index.canCombine('KC_EXLM'), true);
});

test('keycaps say what the key does', () => {
  const names = ['Base', 'Num'];
  assert.deepEqual(describeKey('MO(1)', index, names), { main: 'Num', sub: 'MO', kind: 'layer' });
  assert.deepEqual(describeKey('LT(1,KC_A)', index, names), { main: 'A', sub: 'Num', kind: 'layer' });
  assert.deepEqual(describeKey('LCTL_T(KC_A)', index, names), { main: 'A', sub: 'Ctrl', kind: 'plain' });
  assert.equal(describeKey('KC_FOO', index, names).kind, 'unknown');
});

test('editing one key leaves the original untouched', () => {
  const before = blank();
  const after = setKey(before, 1, 41, 'KC_A');
  assert.equal(keyAt(after.layers[1]!, 41), 'KC_A');
  assert.equal(keyAt(before.layers[1]!, 41), 'KC_TRNS');
  assert.equal(after.layers[0], before.layers[0]);
  assert.equal(keyAt(swapKeys(after, 1, 41, 0).layers[1]!, 0), 'KC_A');
});

test('removing a layer relinks the keys that pointed to it or past it', () => {
  let keymap = blank(4);
  ['MO(1)', 'MO(3)', 'LT(1,KC_A)', 'LT(2, KC_A)', 'TO(0)'].forEach((code, i) => (keymap = setKey(keymap, 0, i, code)));
  keymap = { ...keymap, config: { composedModes: [{ label: 'a', layer: 1 }, { label: 'b', layer: 3 }] } };
  const after = removeLayer(keymap, 1);
  assert.deepEqual(after.layers.map((l) => l.name), ['L0', 'L2', 'L3']);
  assert.deepEqual(after.layers[0]!.keys[0]!.slice(0, 5), ['KC_NO', 'MO(2)', 'KC_A', 'LT(1,KC_A)', 'TO(0)']);
  assert.deepEqual(after.config?.composedModes, [{ label: 'b', layer: 2 }]);
});

test('removing a macro clears the keys that used it', () => {
  const macros = [{ id: 'M0', name: 'x', type: 'text' as const, text: 'x' }];
  const after = removeMacro({ ...setKey(blank(), 0, 0, 'MACRO(M0)'), macros }, 'M0');
  assert.equal(keyAt(after.layers[0]!, 0), 'KC_NO');
  assert.equal(nextMacroId(macros), 'M1');
});

test('blank layers at the end of a keyboard read are dropped', () => {
  const [used, empty] = [setKey(blank(1), 0, 0, 'KC_A').layers[0]!.keys, blank(1).layers[0]!.keys];
  assert.deepEqual(layersFromKeyboard([used, empty, empty], ['Mía']).map((l) => l.name), ['Mía']);
  assert.equal(layersFromKeyboard([used, empty, used, empty], []).length, 3);
  assert.equal(layersFromKeyboard([used, empty, empty], [], 2).length, 2);
});

test('undo and redo walk the same path', () => {
  const history = record(record(startHistory(1), 2), 3);
  assert.equal(undo(undo(history)).present, 1);
  assert.equal(redo(undo(history)).present, 3);
  assert.deepEqual(record(undo(history), 9).future, []);
});

test('the board has every position exactly once', () => {
  const positions = [...halfShapes('left'), ...halfShapes('right')].map((shape) => shape.position);
  assert.deepEqual(positions.sort((a, b) => a - b), Array.from({ length: 42 }, (_, i) => i));
});

test('asks for --origin only where corne-cli would reject the page', () => {
  for (const origin of ['https://flecherdev.github.io', 'http://127.0.0.1:4321', 'http://localhost:4242']) {
    assert.equal(cliOriginFlag(origin), '');
  }
  assert.equal(cliOriginFlag('http://192.168.1.10:8092'), ' --origin http://192.168.1.10:8092');
  assert.equal(cliOriginFlag('https://flecherdev.github.io.evil.com'), ' --origin https://flecherdev.github.io.evil.com');
});
