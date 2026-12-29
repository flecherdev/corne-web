import { useEffect, useRef } from 'preact/hooks';
import { unpackFrame } from '../lib/oled';
import type { ScreenPreview } from '../lib/types';

const LIT = [223, 244, 255, 255];
const PIXEL_SIZE = { horizontal: 4, vertical: 3 };

/** The screen, pixel by pixel, playing its frames. */
export function OledPreview({ preview, label }: { preview: ScreenPreview; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { width, height, frames, frameDelay } = preview;

  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    const images = frames.map((frame) => {
      const image = new ImageData(width, height);
      unpackFrame(frame, { width, height }).forEach((on, i) => on && image.data.set(LIT, i * 4));
      return image;
    });
    let shown = 0;
    const draw = (): void => {
      if (images.length === 0) context.clearRect(0, 0, width, height);
      else context.putImageData(images[shown++ % images.length]!, 0, 0);
    };
    draw();
    if (images.length < 2) return;
    const timer = setInterval(draw, frameDelay);
    return () => clearInterval(timer);
  }, [preview]);

  const scale = width > height ? PIXEL_SIZE.horizontal : PIXEL_SIZE.vertical;
  return (
    <canvas ref={canvas} class="screen" width={width} height={height} style={{ width: `${width * scale}px` }} role="img" aria-label={label} />
  );
}
