// Pictures for the OLED screens: from pixels to the bytes corne-cli puts in the firmware.

import type { Display } from './types';

export const MAX_FRAMES = 120;
/** The keyboard redraws its screens this often, in ms. Faster frames would be skipped. */
const FASTEST_FRAME = 50;

export interface Size {
  width: number;
  height: number;
}

export function screenSize(orientation: Display['orientation']): Size {
  return orientation === 'vertical' ? { width: 32, height: 128 } : { width: 128, height: 32 };
}

export interface Tone {
  /** Brightness from which a pixel is lit, 1 to 255. */
  threshold: number;
  invert: boolean;
  /** Greys as patterns of dots, better for photos than a plain cut. */
  dither: boolean;
}

/** One entry per pixel, 1 when lit. */
export function toMonochrome(rgba: Uint8ClampedArray, { width, height }: Size, { threshold, invert, dither }: Tone): Uint8Array {
  const grey = Float32Array.from({ length: width * height }, (_, i) => {
    const [r, g, b, a] = [rgba[i * 4]!, rgba[i * 4 + 1]!, rgba[i * 4 + 2]!, rgba[i * 4 + 3]!];
    return ((0.299 * r + 0.587 * g + 0.114 * b) * a) / 255;
  });
  const lit = new Uint8Array(width * height);
  const spread = (x: number, y: number, amount: number): void => {
    if (x >= 0 && x < width && y < height) grey[y * width + x]! += amount;
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const on = grey[i]! >= threshold;
      if (dither) {
        // Floyd-Steinberg: what this pixel got wrong goes to the ones still to come.
        const error = (grey[i]! - (on ? 255 : 0)) / 16;
        spread(x + 1, y, error * 7);
        spread(x - 1, y + 1, error * 3);
        spread(x, y + 1, error * 5);
        spread(x + 1, y + 1, error);
      }
      lit[i] = on !== invert ? 1 : 0;
    }
  }
  return lit;
}

/** One byte is 8 vertical pixels, top one first. */
export function packFrame(lit: Uint8Array, { width, height }: Size): string {
  const bytes = new Uint8Array((width * height) / 8);
  lit.forEach((on, i) => {
    const y = Math.floor(i / width);
    if (on) bytes[(y >> 3) * width + (i % width)]! |= 1 << (y & 7);
  });
  return btoa(String.fromCharCode(...bytes));
}

export function unpackFrame(frame: string, { width, height }: Size): Uint8Array {
  const bytes = atob(frame);
  return Uint8Array.from({ length: width * height }, (_, i) => {
    const y = Math.floor(i / width);
    return (bytes.charCodeAt((y >> 3) * width + (i % width)) >> (y & 7)) & 1;
  });
}

/**
 * The keyboard shows every frame for the same time, a GIF does not have to. Picks which
 * frame to show at each step, with fewer steps when there are too many.
 */
export function evenFrames(delays: readonly number[]): { picks: number[]; frameDelay: number } {
  if (delays.length < 2) return { picks: delays.map((_, i) => i), frameDelay: 100 };
  const total = delays.reduce((sum, delay) => sum + delay, 0);
  const frameDelay = Math.ceil(Math.max(FASTEST_FRAME, Math.min(...delays), total / MAX_FRAMES));
  const picks: number[] = [];
  let frame = 0;
  let end = delays[0]!;
  for (let time = 0; time < total && picks.length < MAX_FRAMES; time += frameDelay) {
    while (time >= end && frame < delays.length - 1) end += delays[++frame]!;
    picks.push(frame);
  }
  return { picks, frameDelay };
}
