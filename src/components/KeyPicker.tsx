import { useMemo, useState } from 'preact/hooks';
import {
  describeKey,
  formatAction,
  LAYER_ACTIONS,
  MODIFIER_LABELS,
  MODIFIERS,
  parseAction,
  type KeycodeIndex,
} from '../lib/action';
import type { KeycodeInfo, Macro } from '../lib/types';

interface Props {
  index: KeycodeIndex;
  code: string;
  layerIndex: number;
  layerNames: readonly string[];
  macros: readonly Macro[];
  onChange: (code: string) => void;
}

const CATEGORIES: { id: string; label: string; includes: string[] }[] = [
  { id: 'basic', label: 'Letras y números', includes: ['letters', 'numbers', 'editing'] },
  { id: 'symbols', label: 'Símbolos', includes: ['symbols'] },
  { id: 'modifiers', label: 'Modificadores', includes: ['modifiers'] },
  { id: 'navigation', label: 'Navegación y F1-F24', includes: ['navigation', 'function'] },
  { id: 'numpad', label: 'Numérico', includes: ['numpad'] },
  { id: 'media', label: 'Multimedia y mouse', includes: ['media', 'mouse'] },
  { id: 'system', label: 'Sistema', includes: ['system'] },
];

function matches(info: KeycodeInfo, search: string): boolean {
  const text = search.trim().toLowerCase();
  return [info.label, info.code, ...info.aliases].some((name) => name.toLowerCase().includes(text));
}

export function KeyPicker({ index, code, layerIndex, layerNames, macros, onChange }: Props) {
  const [category, setCategory] = useState('basic');
  const [search, setSearch] = useState('');

  const action = parseAction(code);
  const face = describeKey(code, index, layerNames);
  const canHold = index.canHold(action.tap);
  const canCombine = index.canCombine(action.tap);

  const options = useMemo(() => {
    if (search.trim()) return index.catalog.filter((info) => matches(info, search));
    const { includes = [] } = CATEGORIES.find(({ id }) => id === category) ?? {};
    return index.catalog.filter((info) => includes.includes(info.category));
  }, [index, category, search]);

  /** Picking a new tap keeps the hold or the modifiers when the new key allows them. */
  const chooseTap = (tap: string): void => {
    onChange(
      formatAction({
        tap,
        with: index.canCombine(tap) ? action.with : [],
        hold: index.canHold(tap) ? action.hold : '',
      })
    );
  };

  const toggleModifier = (modifier: string): void => {
    const next = action.with.includes(modifier) ? action.with.filter((m) => m !== modifier) : [...action.with, modifier];
    onChange(formatAction({ tap: action.tap, with: next, hold: '' }));
  };

  return (
    <div class="picker">
      <aside>
        <h2>{face.kind === 'inherit' ? 'Heredada' : face.main || 'Sin función'}{face.sub && <small> {face.sub}</small>}</h2>
        <div class="row">
          <button onClick={() => onChange('KC_TRNS')} aria-pressed={code === 'KC_TRNS'} disabled={layerIndex === 0} title="Hace lo mismo que en la capa de abajo">Heredar</button>
          <button onClick={() => onChange('KC_NO')} aria-pressed={code === 'KC_NO'}>Vaciar</button>
        </div>

        <label>
          Al mantenerla apretada
          <select id="hold" value={action.hold} disabled={!canHold} onChange={(e) => onChange(formatAction({ tap: action.tap, with: [], hold: e.currentTarget.value }))}>
            <option value="">Se repite, como siempre</option>
            <optgroup label="Modificador">
              {Object.entries(MODIFIER_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </optgroup>
            <optgroup label="Capa">
              {layerNames.map((name, i) => i !== layerIndex && <option key={i} value={`layer:${i}`}>{i}: {name}</option>)}
            </optgroup>
          </select>
        </label>

        <fieldset disabled={!canCombine}>
          <legend>Enviarla junto con</legend>
          <div class="row">
            {MODIFIERS.map((modifier) => (
              <button key={modifier} aria-pressed={action.with.includes(modifier)} onClick={() => toggleModifier(modifier)}>
                {MODIFIER_LABELS[modifier]}
              </button>
            ))}
          </div>
        </fieldset>

        <RawCode key={code} code={code} onChange={onChange} />
      </aside>

      <div class="options">
        <input id="search" type="search" placeholder="Buscar tecla" aria-label="Buscar tecla" value={search} onInput={(e) => setSearch(e.currentTarget.value)} />
        {!search.trim() && (
          <div class="categories" role="group" aria-label="Tipo de tecla">
            {CATEGORIES.map(({ id, label }) => (
              <button key={id} aria-pressed={category === id} onClick={() => setCategory(id)}>{label}</button>
            ))}
            <button aria-pressed={category === 'layers'} onClick={() => setCategory('layers')}>Capas</button>
            <button aria-pressed={category === 'macros'} onClick={() => setCategory('macros')}>Macros</button>
          </div>
        )}

        {!search.trim() && category === 'layers' ? (
          <dl class="layer-actions-grid">
            {LAYER_ACTIONS.map(({ fn, label }) => (
              <div key={fn}>
                <dt>{label}</dt>
                <dd class="row">
                  {layerNames.map((name, i) => (
                    <button key={i} aria-pressed={code === `${fn}(${i})`} title={`${fn}(${i})`} onClick={() => onChange(`${fn}(${i})`)}>{name}</button>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        ) : !search.trim() && category === 'macros' ? (
          <div class="row">
            {macros.length === 0 && <p class="hint">Todavía no hay macros. Creá una en la sección Macros.</p>}
            {macros.map(({ id, name }) => (
              <button key={id} aria-pressed={code === `MACRO(${id})`} onClick={() => onChange(`MACRO(${id})`)}>{name || id}</button>
            ))}
          </div>
        ) : (
          <div class="grid">
            {options.map((info) => (
              <button key={info.code} title={info.code} aria-pressed={action.tap === info.code || info.aliases.includes(action.tap)} onClick={() => chooseTap(info.code)}>
                {info.label}
              </button>
            ))}
            {options.length === 0 && <p class="hint">Ninguna tecla coincide con “{search}”.</p>}
          </div>
        )}
      </div>
    </div>
  );
}

function RawCode({ code, onChange }: { code: string; onChange: (code: string) => void }) {
  const [draft, setDraft] = useState(code);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (draft.trim()) onChange(draft.trim());
      }}
    >
      <label>
        Código QMK
        <span class="joined">
          <input id="raw-code" value={draft} maxLength={64} spellcheck={false} onInput={(e) => setDraft(e.currentTarget.value)} />
          <button disabled={!draft.trim() || draft === code}>Usar</button>
        </span>
      </label>
    </form>
  );
}
