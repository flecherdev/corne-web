import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cliOriginFlag } from '../src/lib/origin';
import { describeKey, formatAction, KeycodeIndex, parseAction } from '../src/lib/action.ts';
import { halfShapes } from '../src/lib/geometry.ts';
import { record, redo, startHistory, undo } from '../src/lib/history.ts';
import { addLayer, keyAt, layersFromKeyboard, nextMacroId, removeLayer, removeMacro, sameKeymap, setKey, swapKeys } from '../src/lib/keymap.ts';
import { evenFrames, MAX_FRAMES, packFrame, toMonochrome, unpackFrame } from '../src/lib/oled.ts';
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

test('pasa una imagen a los bytes de la pantalla y la recupera', () => {
  const size = { width: 128, height: 32 };
  const lit = Uint8Array.from({ length: 128 * 32 }, (_, i) => (i % 7 === 0 ? 1 : 0));
  const frame = packFrame(lit, size);
  assert.equal(frame.length, 684);
  assert.deepEqual(unpackFrame(frame, size), lit);

  const corner = new Uint8Array(128 * 32);
  corner[9 * 128 + 3] = 1;
  assert.equal(atob(packFrame(corner, size)).charCodeAt(128 + 3), 0b10);
});

test('pasa a blanco y negro con umbral, inversión y puntos', () => {
  const size = { width: 8, height: 8 };
  const grey = new Uint8ClampedArray(8 * 8 * 4).map((_, i) => (i % 4 === 3 ? 255 : 100));
  const count = (lit: Uint8Array): number => lit.reduce((sum, on) => sum + on, 0);
  const tone = { threshold: 128, invert: false, dither: false };
  assert.equal(count(toMonochrome(grey, size, tone)), 0);
  assert.equal(count(toMonochrome(grey, size, { ...tone, threshold: 90 })), 64);
  assert.equal(count(toMonochrome(grey, size, { ...tone, invert: true })), 64);
  const dots = count(toMonochrome(grey, size, { ...tone, dither: true }));
  assert.ok(dots > 15 && dots < 35, `${dots}`);
  assert.equal(count(toMonochrome(new Uint8ClampedArray(8 * 8 * 4).fill(0), size, tone)), 0);
});

test('reparte los cuadros de un GIF en tiempos iguales', () => {
  assert.deepEqual(evenFrames([0]), { picks: [0], frameDelay: 100 });
  assert.deepEqual(evenFrames([100, 100, 100]), { picks: [0, 1, 2], frameDelay: 100 });
  assert.deepEqual(evenFrames([100, 300]), { picks: [0, 1, 1, 1], frameDelay: 100 });
  const long = evenFrames(new Array(500).fill(20));
  assert.ok(long.picks.length <= MAX_FRAMES);
  assert.equal(long.picks.at(-1)! > 480, true);
});

test('compara perfiles sin mirar el orden de las claves', () => {
  const keymap = blank(1);
  const { name, layers, ...rest } = keymap;
  assert.ok(sameKeymap(keymap, { ...rest, layers, name, description: undefined }));
  assert.ok(!sameKeymap(keymap, { ...keymap, config: { spanishAltGr: true } }));
  assert.ok(!sameKeymap(keymap, setKey(keymap, 0, 3, 'KC_B')));
});
