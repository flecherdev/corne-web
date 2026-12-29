import { setConfig } from '../lib/keymap';
import type { Display, DisplayType, Keymap, OledConfig } from '../lib/types';

interface Props {
  keymap: Keymap;
  onEdit: (keymap: Keymap) => void;
}

const DEFAULT_OLED: OledConfig = { enabled: false, leftDisplay: { type: 'status' }, rightDisplay: { type: 'logo' }, timeout: 60 };

/** `image` and `animation` are left out: corne-cli generates no code for them yet. */
const DISPLAY_TYPES: { type: DisplayType; label: string }[] = [
  { type: 'status', label: 'Capa, mayúsculas y velocidad' },
  { type: 'keylog', label: 'Última tecla' },
  { type: 'custom', label: 'Texto fijo' },
  { type: 'logo', label: 'Nombre del teclado' },
  { type: 'none', label: 'Apagada' },
];
const MAX_LINES = 4;

export function SettingsPanel({ keymap, onEdit }: Props) {
  const { tappingTerm, permissiveHold = false, spanishAltGr = false, oledConfig = DEFAULT_OLED } = keymap.config ?? {};
  const setOled = (changes: Partial<OledConfig>): void => onEdit(setConfig(keymap, { oledConfig: { ...oledConfig, ...changes } }));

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
        <p class="hint">Estos ajustes y las pantallas se instalan con el firmware.</p>
      </section>
      <section>
        <h2>Pantallas OLED</h2>
        <label class="check">
          <input id="oled" type="checkbox" checked={oledConfig.enabled} onChange={(e) => setOled({ enabled: e.currentTarget.checked })} />
          Definir qué muestran
        </label>
        {oledConfig.enabled && (
          <>
            <DisplayFields id="left" label="Mitad conectada por USB" display={oledConfig.leftDisplay} onChange={(leftDisplay) => setOled({ leftDisplay })} />
            <DisplayFields id="right" label="La otra mitad" display={oledConfig.rightDisplay} onChange={(rightDisplay) => setOled({ rightDisplay })} />
            <label>
              Apagarlas después de, en segundos (0 = nunca)
              <input
                id="oled-timeout"
                type="number"
                min={0}
                max={86400}
                value={oledConfig.timeout ?? 60}
                onChange={(e) => {
                  if (e.currentTarget.checkValidity()) setOled({ timeout: Number(e.currentTarget.value) });
                  else e.currentTarget.reportValidity();
                }}
              />
            </label>
          </>
        )}
      </section>
    </div>
  );
}

interface DisplayProps {
  id: string;
  label: string;
  display: Display;
  onChange: (display: Display) => void;
}

function DisplayFields({ id, label, display, onChange }: DisplayProps) {
  const known = DISPLAY_TYPES.some(({ type }) => type === display.type);
  return (
    <>
      <label>
        {label}
        <select id={`display-${id}`} value={display.type} onChange={(e) => onChange({ ...display, type: e.currentTarget.value as DisplayType })}>
          {!known && <option value={display.type}>{display.type} (se configura desde el CLI)</option>}
          {DISPLAY_TYPES.map(({ type, label: text }) => <option key={type} value={type}>{text}</option>)}
        </select>
      </label>
      {display.type === 'custom' && (
        <label>
          Texto, hasta {MAX_LINES} líneas
          <textarea id={`display-text-${id}`} rows={MAX_LINES} value={(display.text ?? []).join('\n')} onChange={(e) => onChange({ ...display, text: e.currentTarget.value.split('\n').slice(0, MAX_LINES) })} />
        </label>
      )}
    </>
  );
}
