// Edits on a keymap. Every function returns a new one, so undo is a list of versions.

import type { Keymap, KeymapConfig, Layer, Macro } from './types';

export const ROW_LENGTHS = [12, 12, 12, 6];
export const KEY_COUNT = 42;
/** QMK packs the layer of a layer-tap in 4 bits. */
export const MAX_LAYERS = 16;

const LAYER_REFERENCE = /^(MO|TG|TT|OSL|TO|DF)\((\d+)\)$/;
const LAYER_TAP_REFERENCE = /^LT\((\d+),\s*(.+)\)$/;

export function keyAt(layer: Layer, position: number): string {
  return layer.keys.flat()[position] ?? 'KC_NO';
}

function mapKeys(layer: Layer, change: (code: string, position: number) => string): Layer {
  let position = 0;
  return { ...layer, keys: layer.keys.map((row) => row.map((code) => change(code, position++))) };
}

function mapLayer(keymap: Keymap, index: number, change: (layer: Layer) => Layer): Keymap {
  return { ...keymap, layers: keymap.layers.map((layer, i) => (i === index ? change(layer) : layer)) };
}

export function setKey(keymap: Keymap, layer: number, position: number, code: string): Keymap {
  return mapLayer(keymap, layer, (current) => mapKeys(current, (old, i) => (i === position ? code : old)));
}

export function swapKeys(keymap: Keymap, layer: number, a: number, b: number): Keymap {
  const { [layer]: target } = keymap.layers;
  if (!target) return keymap;
  const [codeA, codeB] = [keyAt(target, a), keyAt(target, b)];
  return setKey(setKey(keymap, layer, a, codeB), layer, b, codeA);
}

export function renameLayer(keymap: Keymap, layer: number, name: string): Keymap {
  return mapLayer(keymap, layer, (current) => ({ ...current, name }));
}

export function addLayer(keymap: Keymap, name: string): Keymap {
  const keys = ROW_LENGTHS.map((length) => Array.from({ length }, () => 'KC_TRNS'));
  return { ...keymap, layers: [...keymap.layers, { name, keys }] };
}

/** Keys that pointed to the removed layer go blank; those pointing past it follow their layer. */
export function removeLayer(keymap: Keymap, removed: number): Keymap {
  const shift = (n: number): number => (n > removed ? n - 1 : n);
  const relink = (code: string): string => {
    const reference = LAYER_REFERENCE.exec(code);
    if (reference) {
      const target = Number(reference[2]);
      return target === removed ? 'KC_NO' : `${reference[1]}(${shift(target)})`;
    }
    const layerTap = LAYER_TAP_REFERENCE.exec(code);
    if (layerTap) {
      const target = Number(layerTap[1]);
      return target === removed ? layerTap[2]! : `LT(${shift(target)},${layerTap[2]})`;
    }
    return code;
  };

  const { composedModes } = keymap.config ?? {};
  return {
    ...keymap,
    layers: keymap.layers.filter((_, i) => i !== removed).map((layer) => mapKeys(layer, relink)),
    ...(composedModes
      ? {
          config: {
            ...keymap.config,
            composedModes: composedModes
              .filter((mode) => mode.layer !== removed)
              .map((mode) => ({ ...mode, layer: shift(mode.layer) })),
          },
        }
      : {}),
  };
}

export function saveMacro(keymap: Keymap, macro: Macro): Keymap {
  const macros = keymap.macros ?? [];
  const exists = macros.some(({ id }) => id === macro.id);
  return { ...keymap, macros: exists ? macros.map((m) => (m.id === macro.id ? macro : m)) : [...macros, macro] };
}

export function removeMacro(keymap: Keymap, id: string): Keymap {
  const reference = `MACRO(${id})`;
  return {
    ...keymap,
    macros: (keymap.macros ?? []).filter((macro) => macro.id !== id),
    layers: keymap.layers.map((layer) => mapKeys(layer, (code) => (code === reference ? 'KC_NO' : code))),
  };
}

export function nextMacroId(macros: readonly Macro[]): string {
  const used = new Set(macros.map(({ id }) => id));
  let n = 0;
  while (used.has(`M${n}`)) n++;
  return `M${n}`;
}

export function setConfig(keymap: Keymap, changes: Partial<KeymapConfig>): Keymap {
  return { ...keymap, config: { ...keymap.config, ...changes } };
}

/**
 * Layers read from a keyboard, as profile layers. The firmware always reports its full
 * capacity, so blank ones at the end are dropped, down to `minimum`.
 */
export function layersFromKeyboard(read: string[][][], names: readonly string[], minimum = 1): Layer[] {
  const isBlank = (keys: string[][]): boolean => keys.flat().every((code) => code === 'KC_NO' || code === 'KC_TRNS');
  let count = read.length;
  while (count > minimum && isBlank(read[count - 1]!)) count--;
  return read.slice(0, count).map((keys, i) => ({ name: names[i] ?? (i === 0 ? 'Base' : `Capa ${i}`), keys }));
}

/** Whether two profiles would be the same file, whatever the order of their keys. */
export function sameKeymap(a: Keymap, b: Keymap): boolean {
  const canonical = (keymap: Keymap): string =>
    JSON.stringify(keymap, (_, value: unknown) =>
      value !== null && typeof value === 'object' && !Array.isArray(value)
        ? Object.fromEntries(Object.entries(value).sort(([x], [y]) => (x < y ? -1 : 1)))
        : value,
    );
  return canonical(a) === canonical(b);
}
