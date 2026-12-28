import { useState } from 'preact/hooks';
import { describeKey, type KeycodeIndex } from '../lib/action';
import type { Combo, Keymap } from '../lib/types';

interface Props {
  keymap: Keymap;
  index: KeycodeIndex;
  onEdit: (keymap: Keymap) => void;
}

export function CombosPanel({ keymap, index, onEdit }: Props) {
  const combos = keymap.combos ?? [];
  const layerNames = keymap.layers.map(({ name }) => name);
  const label = (code: string): string => {
    const { main, sub } = describeKey(code, index, layerNames);
    return sub ? `${main} (${sub})` : main || code;
  };
  // A combo is matched by keycode, so only keys present in some layer can trigger it.
  const available = [...new Set(keymap.layers.flatMap((layer) => layer.keys.flat()))].filter(
    (code) => code !== 'KC_NO' && code !== 'KC_TRNS'
  );

  return (
    <div class="columns">
      <section>
        <h2>Combos</h2>
        <p class="hint">Dos o más teclas apretadas a la vez que mandan otra. Se instalan con el firmware.</p>
        <ul class="list">
          {combos.map((combo, i) => (
            <li key={i}>
              <div><b>{combo.keys.map(label).join(' + ')}</b><span>manda {label(combo.output)}{combo.term ? `, hasta ${combo.term} ms` : ''}</span></div>
              <button onClick={() => onEdit({ ...keymap, combos: combos.filter((_, j) => j !== i) })}>Quitar</button>
            </li>
          ))}
        </ul>
      </section>
      <ComboForm
        key={combos.length}
        available={available}
        catalog={index.catalog.filter(({ value }) => value > 1).map(({ code }) => code)}
        label={label}
        onAdd={(combo) => onEdit({ ...keymap, combos: [...combos, combo] })}
      />
    </div>
  );
}

interface FormProps {
  available: string[];
  catalog: string[];
  label: (code: string) => string;
  onAdd: (combo: Combo) => void;
}

function ComboForm({ available, catalog, label, onAdd }: FormProps) {
  const [keys, setKeys] = useState<string[]>([]);
  const [output, setOutput] = useState('KC_ESC');
  const [term, setTerm] = useState('');

  const submit = (event: Event): void => {
    event.preventDefault();
    onAdd({ name: keys.map(label).join('+'), keys, output, ...(term ? { term: Number(term) } : {}) });
  };

  return (
    <form class="box" onSubmit={submit}>
      <h3>Combo nuevo</h3>
      <fieldset>
        <legend>Apretando juntas</legend>
        <div class="grid small">
          {available.map((code) => (
            <button
              key={code}
              type="button"
              title={code}
              aria-pressed={keys.includes(code)}
              onClick={() => setKeys(keys.includes(code) ? keys.filter((k) => k !== code) : [...keys, code])}
            >
              {label(code)}
            </button>
          ))}
        </div>
      </fieldset>
      <label>
        Manda
        <select id="combo-output" value={output} onChange={(e) => setOutput(e.currentTarget.value)}>
          {catalog.map((code) => <option key={code} value={code}>{label(code)}</option>)}
        </select>
      </label>
      <label>
        Tiempo máximo entre teclas, en ms (opcional)
        <input id="combo-term" type="number" min={1} max={5000} placeholder="50" value={term} onInput={(e) => setTerm(e.currentTarget.value)} />
      </label>
      <div class="actions">
        <button class="primary" disabled={keys.length < 2 || keys.length > 8}>Agregar combo</button>
      </div>
    </form>
  );
}
