// Shapes returned by corne-cli's local API (docs/tecnica/API_LOCAL.md over there).

export interface Layer {
  name: string;
  /** Rows of 12, 12, 12 and 6 (thumbs) keycodes. */
  keys: string[][];
}

export interface Macro {
  id: string;
  name: string;
  type: 'text' | 'tap-sequence';
  text?: string;
  sequence?: string[];
}

export interface Combo {
  name: string;
  keys: string[];
  output: string;
  term?: number;
}

export type DisplayType = 'keys' | 'layer' | 'wpm' | 'status' | 'keylog' | 'custom' | 'logo' | 'image' | 'animation' | 'none';
export type DisplayFont = 'condensed' | 'mono' | 'pixel';
export type DisplaySize = 8 | 16 | 24 | 32 | 48;

export interface Display {
  type: DisplayType;
  text?: string[];
  font?: DisplayFont;
  /** Height of the letters, in pixels. */
  size?: DisplaySize;
  /** `keys`: what is being typed instead of the last key. */
  trail?: boolean;
  orientation?: 'horizontal' | 'vertical';
  flip?: boolean;
  /** Base64, 512 bytes each: see oled.ts. */
  frames?: string[];
  frameDelay?: number;
}

export interface ScreenPreview {
  width: number;
  height: number;
  frameDelay: number;
  frames: string[];
}

export interface OledConfig {
  enabled: boolean;
  leftDisplay: Display;
  rightDisplay: Display;
  timeout?: number;
  clearKeysAfter?: number;
}

export interface KeymapConfig {
  tappingTerm?: number;
  permissiveHold?: boolean;
  spanishAltGr?: boolean;
  via?: { enabled: boolean };
  oledConfig?: OledConfig;
  composedModes?: { label: string; layer: number }[];
}

export interface Keymap {
  name: string;
  description?: string;
  layers: Layer[];
  macros?: Macro[];
  combos?: Combo[];
  config?: KeymapConfig;
}

export interface KeycodeInfo {
  code: string;
  value: number;
  label: string;
  category: string;
  aliases: string[];
  legacy: string[];
}

export interface Template {
  name: string;
  description?: string;
  layerNames: string[];
}

export interface ProfileSummary {
  name: string;
  description?: string;
  layers: number;
}

export interface KeyboardStatus {
  connected: boolean;
  via: boolean;
  product?: string;
  layerCount?: number;
  reason?: string;
}

export interface FirmwareEnvironment {
  qmkHome: string | null;
  qmkCli: boolean;
}

export interface Build {
  id: string;
  profile: string;
  state: 'running' | 'succeeded' | 'failed';
  log: string[];
  nextLine: number;
  error?: string;
}

export interface Validation {
  valid: boolean;
  errors: string[];
  warnings: string[];
}
