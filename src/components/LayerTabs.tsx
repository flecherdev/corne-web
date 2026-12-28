import { addLayer, MAX_LAYERS, removeLayer, renameLayer } from '../lib/keymap';
import type { Keymap } from '../lib/types';

interface Props {
  keymap: Keymap;
  active: number;
  onSelect: (layer: number) => void;
  onEdit: (keymap: Keymap) => void;
}

export function LayerTabs({ keymap, active, onSelect, onEdit }: Props) {
  const { layers } = keymap;
  const current = layers[active]!;

  const rename = (): void => {
    const name = window.prompt('Nombre de la capa', current.name)?.trim();
    if (name) onEdit(renameLayer(keymap, active, name.slice(0, 64)));
  };

  return (
    <div class="layers">
      <div class="layer-list" role="group" aria-label="Capas">
        {layers.map(({ name }, i) => (
          <button key={i} aria-pressed={i === active} onClick={() => onSelect(i)}>
            <b>{i}</b> {name}
          </button>
        ))}
      </div>
      <div class="layer-actions">
        <button
          class="link"
          disabled={layers.length >= MAX_LAYERS}
          onClick={() => {
            onEdit(addLayer(keymap, `Capa ${layers.length}`));
            onSelect(layers.length);
          }}
        >
          Agregar capa
        </button>
        <button class="link" onClick={rename}>Renombrar</button>
        {/* Layer 0 is where the keyboard starts; without it nothing works. */}
        <button
          class="link"
          disabled={active === 0}
          onClick={() => {
            onEdit(removeLayer(keymap, active));
            onSelect(active - 1);
          }}
        >
          Quitar capa
        </button>
      </div>
    </div>
  );
}
