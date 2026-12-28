// Where each of the 42 keys sits on the real board, in key units, for the left half.
// The right half is its mirror image.

export interface KeyShape {
  position: number;
  x: number;
  y: number;
  height: number;
  rotation: number;
}

export const HALF_WIDTH = 7.25;
export const HALF_HEIGHT = 5;

const COLUMN_OFFSETS = [0.375, 0.375, 0.125, 0, 0.125, 0.25];
const THUMBS = [
  { x: 3.5, y: 3.35, height: 1, rotation: 0 },
  { x: 4.6, y: 3.45, height: 1, rotation: 15 },
  { x: 5.8, y: 3.25, height: 1.5, rotation: 30 },
];

export function halfShapes(side: 'left' | 'right'): KeyShape[] {
  const isLeft = side === 'left';
  const fingers = [0, 1, 2].flatMap((row) =>
    COLUMN_OFFSETS.map((offset, column) => ({
      position: row * 12 + (isLeft ? column : 11 - column),
      x: isLeft ? column : HALF_WIDTH - 1 - column,
      y: row + offset,
      height: 1,
      rotation: 0,
    }))
  );
  const thumbs = THUMBS.map((thumb, i) => ({
    ...thumb,
    position: isLeft ? 36 + i : 41 - i,
    x: isLeft ? thumb.x : HALF_WIDTH - 1 - thumb.x,
    rotation: isLeft ? thumb.rotation : -thumb.rotation,
  }));
  return [...fingers, ...thumbs];
}
