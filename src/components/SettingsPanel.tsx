import { setConfig } from '../lib/keymap';
import type { Keymap } from '../lib/types';

interface Props {
  keymap: Keymap;
  onEdit: (keymap: Keymap) => void;
}

export function SettingsPanel({ keymap, onEdit }: Props) {
  const { tappingTerm, permissiveHold = false, spanishAltGr = false } = keymap.config ?? {};

  return (
    <div class="columns">
      <section>
        <h2>Perfil y tiempos</h2>
        <label>
          Descripción del perfil
          <input id="description" value={keymap.description ?? ''} maxLength={500} onChange={(e) => onEdit({ ...keymap, description: e.currentTarget.value })} />
        </label>
        <label>
          Cuánto hay que mantener una tecla para que cuente como apretada, en ms
          <input
            id="tapping-term"
            type="number"
            min={50}
            max={1000}
            step={10}
            value={tappingTerm ?? 200}
            onChange={(e) => {
              if (e.currentTarget.checkValidity()) onEdit(setConfig(keymap, { tappingTerm: Number(e.currentTarget.value) }));
              else e.currentTarget.reportValidity();
            }}
          />
        </label>
        <label class="check">
          <input id="permissive-hold" type="checkbox" checked={permissiveHold} onChange={(e) => onEdit(setConfig(keymap, { permissiveHold: e.currentTarget.checked }))} />
          Contarla antes si tocás otra tecla mientras tanto
        </label>
        <label class="check">
          <input id="spanish-altgr" type="checkbox" checked={spanishAltGr} onChange={(e) => onEdit(setConfig(keymap, { spanishAltGr: e.currentTarget.checked }))} />
          Escribir ñ, acentos, ¿ y ¡ con AltGr
        </label>
        <p class="hint">Para Windows con teclado en inglés (Estados Unidos): AltGr + N es ñ. Necesita una tecla AltGr en el perfil.</p>
        <p class="hint">Estos ajustes se instalan con el firmware.</p>
      </section>
    </div>
  );
}
