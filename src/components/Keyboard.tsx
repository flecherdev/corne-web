import { useState } from 'preact/hooks';
import { describeKey, type KeycodeIndex } from '../lib/action';
import { HALF_HEIGHT, HALF_WIDTH, halfShapes, type KeyShape } from '../lib/geometry';
import { keyAt } from '../lib/keymap';
import type { Layer } from '../lib/types';

interface Props {
  layer: Layer;
  layerNames: readonly string[];
  index: KeycodeIndex;
  selected: number;
  onSelect: (position: number) => void;
  onSwap: (from: number, to: number) => void;
}

const SIDES = [
  { side: 'left', label: 'Mitad izquierda', shapes: halfShapes('left') },
  { side: 'right', label: 'Mitad derecha', shapes: halfShapes('right') },
] as const;

const percent = (value: number, total: number): string => `${(value / total) * 100}%`;

function placement({ x, y, height, rotation }: KeyShape): Record<string, string> {
  return {
    left: percent(x, HALF_WIDTH),
    top: percent(y, HALF_HEIGHT),
    width: percent(1, HALF_WIDTH),
    height: percent(height, HALF_HEIGHT),
    transform: `rotate(${rotation}deg)`,
  };
}

export function Keyboard({ layer, layerNames, index, selected, onSelect, onSwap }: Props) {
  const [dropTarget, setDropTarget] = useState<number | null>(null);

  return (
    <div class="halves">
      {SIDES.map(({ side, label, shapes }) => (
        <div key={side} class={`half ${side}`} role="group" aria-label={label}>
          <div class="oled" aria-hidden="true"><span>{layer.name}</span></div>
          {shapes.map((shape) => {
            const { position } = shape;
            const code = keyAt(layer, position);
            const face = describeKey(code, index, layerNames);
            return (
              <button
                key={position}
                class={`cap ${face.kind} ${dropTarget === position ? 'drop' : ''}`}
                style={placement(shape)}
                title={code}
                aria-label={`Tecla ${position}: ${face.kind === 'inherit' ? 'heredada' : face.main || 'vacía'}${face.sub ? `, ${face.sub}` : ''}`}
                aria-pressed={selected === position}
                onClick={() => onSelect(position)}
                draggable
                onDragStart={(event) => event.dataTransfer?.setData('text/plain', String(position))}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDropTarget(position);
                }}
                onDragLeave={() => setDropTarget(null)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDropTarget(null);
                  const text = event.dataTransfer?.getData('text/plain') ?? '';
                  const from = /^\d+$/.test(text) ? Number(text) : position;
                  if (from !== position && from < 42) {
                    onSwap(from, position);
                    onSelect(position);
                  }
                }}
              >
                <span class={face.main.length > 4 ? 'main long' : 'main'}>{face.main}</span>
                {face.sub && <span class="sub">{face.sub}</span>}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
