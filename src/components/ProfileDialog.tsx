import { useEffect, useRef, useState } from 'preact/hooks';
import type { ApiError, CorneApi } from '../lib/api';
import { layersFromKeyboard } from '../lib/keymap';
import type { Keymap, Template } from '../lib/types';

interface Props {
  api: CorneApi;
  templates: Template[];
  current: Keymap | null;
  onCreated: (keymap: Keymap) => Promise<void>;
  /** Missing when there is no profile to go back to. */
  onCancel?: () => void;
}

const FROM_KEYBOARD = 'keyboard';
const FROM_CURRENT = 'current';

export function ProfileDialog({ api, templates, current, onCreated, onCancel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState('');
  const [source, setSource] = useState(`template:${templates[0]?.name ?? ''}`);
  const [canRead, setCanRead] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => dialog.current?.showModal(), []);
  useEffect(() => {
    api.keyboard().then(
      ({ via }) => {
        setCanRead(via);
        // Starting from what the keyboard already does is what most people want first.
        if (via && !current) setSource(FROM_KEYBOARD);
      },
      () => setCanRead(false)
    );
  }, [api, current]);

  const create = async (): Promise<Keymap> => {
    if (source === FROM_KEYBOARD) {
      const layers = layersFromKeyboard(await api.readKeyboard(), []);
      return api.createFromKeymap(name.trim(), { layers, config: { via: { enabled: true } } });
    }
    if (source === FROM_CURRENT && current) return api.createFromKeymap(name.trim(), current);
    return api.createFromTemplate(name.trim(), source.replace('template:', ''));
  };

  const submit = async (event: Event): Promise<void> => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onCreated(await create());
    } catch (failure) {
      setError((failure as ApiError).message);
      setBusy(false);
    }
  };

  const chosen = templates.find((template) => source === `template:${template.name}`);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="new-profile-title"
      onCancel={(event) => {
        event.preventDefault();
        onCancel?.();
      }}
    >
      <form onSubmit={submit}>
        <h2 id="new-profile-title">{current ? 'Perfil nuevo' : 'Creá tu primer perfil'}</h2>
        <label>
          Nombre
          <input id="profile-name" value={name} onInput={(e) => setName(e.currentTarget.value)} maxLength={64} required autoFocus />
        </label>
        <label>
          Empezar desde
          <select id="profile-source" value={source} onChange={(e) => setSource(e.currentTarget.value)}>
            {canRead && <option value={FROM_KEYBOARD}>Lo que tiene el teclado ahora</option>}
            {current && <option value={FROM_CURRENT}>Una copia de {current.name}</option>}
            <optgroup label="Templates">
              {templates.map((template) => (
                <option key={template.name} value={`template:${template.name}`}>{template.name}</option>
              ))}
            </optgroup>
          </select>
        </label>
        {chosen?.description && <p class="hint">{chosen.description}</p>}
        {error && <p class="notice error" role="alert">{error}</p>}
        <div class="actions">
          {onCancel && <button type="button" onClick={onCancel}>Cancelar</button>}
          <button class="primary" disabled={busy || !name.trim()}>{busy ? 'Creando…' : 'Crear perfil'}</button>
        </div>
      </form>
    </dialog>
  );
}
