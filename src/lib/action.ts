// What a key does, split into the parts the picker edits, and back to a QMK keycode:
// LCTL(KC_S) is "S with Ctrl", LSFT_T(KC_F) is "F when tapped, Shift when held".

import type { KeycodeInfo } from './types';

export const MODIFIERS = ['LCTL', 'LSFT', 'LALT', 'LGUI'] as const;
export type Modifier = (typeof MODIFIERS)[number];

export const MODIFIER_LABELS: Record<string, string> = {
  LCTL: 'Ctrl',
  LSFT: 'Shift',
  LALT: 'Alt',
  LGUI: 'Gui',
  RCTL: 'Ctrl der.',
  RSFT: 'Shift der.',
  RALT: 'AltGr',
  RGUI: 'Gui der.',
};

/** Layer functions in the order they are most useful, with what they do. */
export const LAYER_ACTIONS = [
  { fn: 'MO', label: 'Mientras la mantenés' },
  { fn: 'TG', label: 'Prender o apagar' },
  { fn: 'TT', label: 'Mantener, o tocar varias veces' },
  { fn: 'OSL', label: 'Solo para la próxima tecla' },
  { fn: 'TO', label: 'Pasar a esta capa' },
] as const;

export interface KeyAction {
  /** Keycode sent on tap, without modifiers. */
  tap: string;
  with: string[];
  /** Modifier name, `layer:<n>`, or empty for a plain key. */
  hold: string;
}

const MOD = '[LR](?:CTL|SFT|ALT|GUI)';
const WRAPPED = new RegExp(`^(${MOD})\\((.+)\\)$`);
const MOD_TAP = new RegExp(`^(${MOD})_T\\((.+)\\)$`);
const LAYER_TAP = /^LT\((\d+),\s*(.+)\)$/;
const LAYER = /^(MO|TG|TT|OSL|TO|DF)\((\d+)\)$/;
const MACRO = /^MACRO\((\w+)\)$/;

export function parseAction(code: string): KeyAction {
  const modTap = MOD_TAP.exec(code);
  if (modTap) return { tap: modTap[2]!, with: [], hold: modTap[1]! };

  const layerTap = LAYER_TAP.exec(code);
  if (layerTap) return { tap: layerTap[2]!, with: [], hold: `layer:${layerTap[1]}` };

  const modifiers: string[] = [];
  let tap = code;
  for (let match = WRAPPED.exec(tap); match; match = WRAPPED.exec(tap)) {
    modifiers.push(match[1]!);
    tap = match[2]!;
  }
  return { tap, with: modifiers, hold: '' };
}

/** A key can add modifiers or have a hold action, never both: QMK has no room for it. */
export function formatAction({ tap, with: modifiers, hold }: KeyAction): string {
  if (hold.startsWith('layer:')) return `LT(${hold.slice('layer:'.length)},${tap})`;
  if (hold) return `${hold}_T(${tap})`;
  return modifiers.reduceRight((inner, modifier) => `${modifier}(${inner})`, tap);
}

export class KeycodeIndex {
  private readonly byName = new Map<string, KeycodeInfo>();

  constructor(readonly catalog: readonly KeycodeInfo[]) {
    for (const info of catalog) {
      for (const name of [info.code, ...info.aliases, ...info.legacy]) this.byName.set(name, info);
    }
  }

  find(code: string): KeycodeInfo | undefined {
    return this.byName.get(code);
  }

  /** Keys that send a single plain code: the only ones that can also have a hold action. */
  canHold(code: string): boolean {
    const value = this.find(code)?.value;
    return value !== undefined && value > 1 && value <= 0xff;
  }

  canCombine(code: string): boolean {
    const value = this.find(code)?.value;
    return value !== undefined && value > 1 && value < 0x2000;
  }
}

export interface KeyFace {
  main: string;
  /** What holding the key does, or the modifiers it adds. */
  sub?: string;
  kind: 'plain' | 'modifier' | 'layer' | 'macro' | 'empty' | 'inherit' | 'unknown';
}

/** What to print on a keycap. */
export function describeKey(code: string, index: KeycodeIndex, layerNames: readonly string[]): KeyFace {
  const layerName = (n: string): string => layerNames[Number(n)] ?? `Capa ${n}`;

  const layer = LAYER.exec(code);
  if (layer) return { main: layerName(layer[2]!), sub: layer[1]!, kind: 'layer' };

  const macro = MACRO.exec(code);
  if (macro) return { main: macro[1]!, sub: 'macro', kind: 'macro' };

  const action = parseAction(code);
  const info = index.find(action.tap);
  if (!info) return { main: code, kind: 'unknown' };
  if (info.code === 'KC_NO') return { main: '', kind: 'empty' };
  if (info.code === 'KC_TRNS') return { main: '▽', kind: 'inherit' };

  if (action.hold.startsWith('layer:')) {
    return { main: info.label, sub: layerName(action.hold.slice('layer:'.length)), kind: 'layer' };
  }
  const sub = [action.hold, ...action.with].filter(Boolean).map((m) => MODIFIER_LABELS[m] ?? m).join('+');
  return { main: info.label, ...(sub ? { sub } : {}), kind: info.category === 'modifiers' ? 'modifier' : 'plain' };
}
