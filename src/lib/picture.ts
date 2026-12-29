// Reads image and GIF files with the browser and fits them to an OLED screen.

import { evenFrames, packFrame, screenSize, toMonochrome, unpackFrame, type Size, type Tone } from './oled';
import type { Display } from './types';

/** Bigger pictures are only slower to convert: the screen has 128 x 32 pixels. */
const MAX_SIDE = 512;
const MAX_SOURCE_FRAMES = 600;

export interface Picture {
  frames: ImageBitmap[];
  /** Milliseconds each one lasts. */
  delays: number[];
}

export interface Adjustments extends Tone {
  fit: 'contain' | 'cover';
}

// Not in TypeScript's DOM types yet.
interface AnimatedDecoder {
  tracks: { ready: Promise<void>; selectedTrack: { frameCount: number } | null };
  completed: Promise<void>;
  decode(options: { frameIndex: number }): Promise<{ image: VideoFrame }>;
  close(): void;
}
type AnimatedDecoderClass = new (init: { data: ArrayBuffer; type: string }) => AnimatedDecoder;

function shrink({ width, height }: Size): ImageBitmapOptions {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  return { resizeWidth: Math.max(1, Math.round(width * scale)), resizeHeight: Math.max(1, Math.round(height * scale)), resizeQuality: 'high' };
}

export async function readPicture(file: File): Promise<Picture> {
  const { ImageDecoder } = window as { ImageDecoder?: AnimatedDecoderClass };
  if (!ImageDecoder || !/^image\/(gif|webp|png|apng)$/.test(file.type)) {
    const whole = await createImageBitmap(file);
    return { frames: [await createImageBitmap(whole, shrink(whole))], delays: [0] };
  }

  const decoder = new ImageDecoder({ data: await file.arrayBuffer(), type: file.type });
  try {
    await decoder.tracks.ready;
    await decoder.completed;
    const count = Math.min(decoder.tracks.selectedTrack?.frameCount ?? 1, MAX_SOURCE_FRAMES);
    const picture: Picture = { frames: [], delays: [] };
    for (let frameIndex = 0; frameIndex < count; frameIndex++) {
      const { image } = await decoder.decode({ frameIndex });
      picture.frames.push(await createImageBitmap(image, shrink({ width: image.displayWidth, height: image.displayHeight })));
      // Browsers show GIFs without a duration at 10 frames per second.
      picture.delays.push(image.duration ? image.duration / 1000 : 100);
      image.close();
    }
    return picture;
  } finally {
    decoder.close();
  }
}

/** A picture already converted, to fit it again when the screen is turned. */
export async function pictureOf({ frames = [], frameDelay = 100, orientation }: Display): Promise<Picture> {
  const size = screenSize(orientation);
  const bitmaps = frames.map((frame) => {
    const rgba = new Uint8ClampedArray(size.width * size.height * 4);
    unpackFrame(frame, size).forEach((on, i) => rgba.fill(on ? 255 : 0, i * 4, i * 4 + 4));
    return createImageBitmap(new ImageData(rgba, size.width, size.height));
  });
  return { frames: await Promise.all(bitmaps), delays: frames.map(() => frameDelay) };
}

/** What the picture adds to the display: its frames and how long each one stays. */
export function convertPicture(
  { frames, delays }: Picture,
  orientation: Display['orientation'],
  { fit, ...tone }: Adjustments,
): Pick<Display, 'type' | 'frames' | 'frameDelay'> {
  const size = screenSize(orientation);
  const canvas = new OffscreenCanvas(size.width, size.height);
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.imageSmoothingQuality = 'high';
  const packed = frames.map((frame) => {
    const scales = [size.width / frame.width, size.height / frame.height];
    const scale = fit === 'cover' ? Math.max(...scales) : Math.min(...scales);
    const [width, height] = [frame.width * scale, frame.height * scale];
    context.clearRect(0, 0, size.width, size.height);
    context.drawImage(frame, (size.width - width) / 2, (size.height - height) / 2, width, height);
    return packFrame(toMonochrome(context.getImageData(0, 0, size.width, size.height).data, size, tone), size);
  });
  const { picks, frameDelay } = evenFrames(delays);
  return { type: packed.length > 1 ? 'animation' : 'image', frames: picks.map((i) => packed[i]!), frameDelay };
}
