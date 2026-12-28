import { useState } from 'preact/hooks';
import { nextMacroId, removeMacro, saveMacro } from '../lib/keymap';
import type { Keymap, Macro } from '../lib/types';

interface Props {
  keymap: Keymap;
  onEdit: (keymap: Keymap) => void;
}

export function MacrosPanel({ keymap, onEdit }: Props) {
  const macros = keymap.macros ?? [];
  const [editing, setEditing] = useState<Macro | null>(null);
  const isNew = editing !== null && !macros.some(({ id }) => id === editing.id);

  return (
    <div class="columns">
      <section>
        <h2>Macros</h2>
        <p class="hint">Una tecla que escribe un texto o toca varias teclas seguidas. Se asignan desde Tecla y se instalan con el firmware.</p>
        <ul class="list">
          {macros.map((macro) => (
            <li key={macro.id}>
              <div><b>{macro.name || macro.id}</b><code>{macro.type === 'text' ? macro.text : (macro.sequence ?? []).join(' ')}</code></div>
              <button onClick={() => setEditing(macro)}>Editar</button>
              <button onClick={() => {
                onEdit(removeMacro(keymap, macro.id));
                if (editing?.id === macro.id) setEditing(null);
              }}>Quitar</button>
            </li>
          ))}
        </ul>
        <button onClick={() => setEditing({ id: nextMacroId(macros), name: '', type: 'text', text: '' })}>Agregar macro</button>
      </section>
      {editing && (
        <MacroForm
          key={editing.id}
          macro={editing}
          isNew={isNew}
          onCancel={() => setEditing(null)}
          onSave={(macro) => {
            onEdit(saveMacro(keymap, macro));
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

interface FormProps {
  macro: Macro;
  isNew: boolean;
  onSave: (macro: Macro) => void;
  onCancel: () => void;
}

function MacroForm({ macro, isNew, onSave, onCancel }: FormProps) {
  const [name, setName] = useState(macro.name);
  const [type, setType] = useState(macro.type);
  const [content, setContent] = useState(macro.type === 'text' ? macro.text ?? '' : (macro.sequence ?? []).join(' '));

  const submit = (event: Event): void => {
    event.preventDefault();
    const base = { id: macro.id, name: name.trim(), type };
    onSave(type === 'text' ? { ...base, text: content } : { ...base, sequence: content.split(/\s+/).filter(Boolean) });
  };

  return (
    <form class="box" onSubmit={submit}>
      <h3>{isNew ? 'Macro nueva' : `Editar ${macro.name}`}</h3>
      <label>Nombre<input id="macro-name" value={name} maxLength={64} required onInput={(e) => setName(e.currentTarget.value)} /></label>
      <label>
        Qué hace
        <select id="macro-type" value={type} onChange={(e) => {
          setType(e.currentTarget.value as Macro['type']);
          setContent('');
        }}>
          <option value="text">Escribe un texto</option>
          <option value="tap-sequence">Toca teclas en orden</option>
        </select>
      </label>
      <label>
        {type === 'text' ? 'Texto' : 'Códigos separados por espacios'}
        <textarea id="macro-content" rows={3} required value={content} placeholder={type === 'text' ? 'git status' : 'LCTL(KC_C) LCTL(KC_V)'} onInput={(e) => setContent(e.currentTarget.value)} />
      </label>
      {type === 'text' && <p class="hint">Sin tildes ni ñ: QMK escribe como un teclado de EE. UU.</p>}
      <div class="actions">
        <button type="button" onClick={onCancel}>Cancelar</button>
        <button class="primary">{isNew ? 'Agregar' : 'Listo'}</button>
      </div>
    </form>
  );
}
