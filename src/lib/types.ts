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

export type DisplayType = 'logo' | 'status' | 'keylog' | 'custom' | 'image' | 'animation' | 'none';

export interface Display {
  type: DisplayType;
  text?: string[];
}

export interface OledConfig {
  enabled: boolean;
  leftDisplay: Display;
  rightDisplay: Display;
  timeout?: number;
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
